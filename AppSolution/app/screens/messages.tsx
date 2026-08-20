import React, { useEffect, useState, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useAuth } from "../../providers/AuthProvider";
import { API_BASE_URL, WS_BASE_URL } from "@/lib/config"; 

interface Mensaje {
  id?: string;
  incidencia_id: string;
  user_email: string;
  comment: string;
  created_at: string;
}

interface ChatScreenProps {
  incidenciaId: string;
}

const ChatScreen: React.FC<ChatScreenProps> = ({ incidenciaId }) => {
  const [messages, setMessages] = useState<Mensaje[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [storedToken, setStoredToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const ws = useRef<WebSocket | null>(null);
  const reconnectAttempts = useRef(0);

  const { userEmail } = useAuth();

  // --- Cargar token ---
  useEffect(() => {
    AsyncStorage.getItem("token").then(token => {
      setStoredToken(token);
      if (!token) console.warn("[CHAT] Token no disponible");
    });
  }, []);

  // --- Cargar mensajes previos ---
  useEffect(() => {
    if (!storedToken) return;

    const cargarMensajes = async () => {
      try {
        setLoading(true);
        const res = await fetch(
          `${API_BASE_URL}/incidencias/${incidenciaId}/mensajes`,
          { headers: { Authorization: `Bearer ${storedToken}` } }
        );
        const data = await res.json();
        if (res.ok) {
          const mensajesOrdenados = data
            .map((msg: Mensaje) => ({ ...msg, created_at: new Date(msg.created_at).toISOString() }))
            .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
          setMessages(mensajesOrdenados);
        } else {
          console.error("[CHAT] Error cargando mensajes:", data);
        }
      } catch (err) {
        console.error("[CHAT] Error al obtener mensajes:", err);
      } finally {
        setLoading(false);
      }
    };

    cargarMensajes();
  }, [storedToken, incidenciaId]);

  // --- WebSocket ---
  useEffect(() => {
    if (!storedToken) return;

    const connectWS = () => {
      ws.current = new WebSocket(`${WS_BASE_URL}/ws`);

      ws.current.onopen = () => {
        reconnectAttempts.current = 0;
        ws.current?.send(JSON.stringify({ token: storedToken }));
      };

      ws.current.onmessage = (event) => {
        const payload = JSON.parse(event.data);
        const mensajeReal: Mensaje = payload.new || payload;
        const fechaValida = mensajeReal.created_at ? new Date(mensajeReal.created_at).toISOString() : new Date().toISOString();

        if (mensajeReal.incidencia_id === incidenciaId) {
          setMessages(prev => {
            // Reemplaza temporal por real
            const indexTemp = prev.findIndex(
            m => typeof m.id === "string" && m.id.startsWith("temp-") && m.comment === mensajeReal.comment
            );
            if (indexTemp >= 0) {
              const newArr = [...prev];
              newArr[indexTemp] = { ...mensajeReal, created_at: fechaValida };
              return newArr.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
            }

            // Evita duplicados por id
            if (prev.some(m => m.id === mensajeReal.id)) return prev;

            return [...prev, { ...mensajeReal, created_at: fechaValida }].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
          });
        }
      };

      ws.current.onerror = (err) => console.error("[WS] Error:", err);
      ws.current.onclose = (e) => {
        if (reconnectAttempts.current < 5) {
          reconnectAttempts.current++;
          setTimeout(connectWS, 3000);
        } else {
          console.warn("[WS] Máximo reintentos alcanzado");
        }
      };
    };

    connectWS();
    return () => ws.current?.close();
  }, [storedToken, incidenciaId]);

  // --- Enviar mensaje ---
  const enviarMensaje = async () => {
    if (!newMessage.trim() || !storedToken) return;

    const mensajeTemporal: Mensaje = {
      id: "temp-" + Date.now(),
      incidencia_id: incidenciaId,
      user_email: userEmail || "Desconocido",
      comment: newMessage,
      created_at: new Date().toISOString(),
    };

    setMessages(prev => [...prev, mensajeTemporal]);
    setNewMessage("");
    setSending(true);

    try {
      const res = await fetch(`${API_BASE_URL}/incidencias/mensaje`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${storedToken}` },
        body: JSON.stringify({ incidencia_id: incidenciaId, comment: mensajeTemporal.comment }),
      });

      const data: Mensaje = await res.json();

      if (!res.ok) {
        Alert.alert("Error", "No se pudo enviar el mensaje");
        setMessages(prev => prev.filter(m => m.id !== mensajeTemporal.id));
      } else {
        // Reemplaza temporal por real
        setMessages(prev => prev.map(m => m.id === mensajeTemporal.id ? { ...data } : m));
      }
    } catch (err) {
      console.error("[CHAT] Error en fetch:", err);
      Alert.alert("Error", "No se pudo conectar con el servidor");
      setMessages(prev => prev.filter(m => m.id !== mensajeTemporal.id));
    } finally {
      setSending(false);
    }
  };

  const renderItem = ({ item }: { item: Mensaje }) => {
    const isMe = item.user_email === userEmail;
    const hora = item.created_at ? new Date(item.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "";

    return (
      <View style={[styles.messageContainer, isMe ? styles.myContainer : styles.otherContainer]}>
        <View style={[styles.message, isMe ? styles.myMessage : styles.otherMessage]}>
          {!isMe && <Text style={styles.user}>{item.user_email}</Text>}
          <Text style={styles.comment}>{item.comment}</Text>
          <Text style={styles.time}>{hora}</Text>
        </View>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={Platform.OS === "ios" ? 80 : 0}>
      {loading ? (
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
          <ActivityIndicator size="large" color="#4e91fc" />
        </View>
      ) : (
        <FlatList
          data={messages}
          keyExtractor={(item, index) => item.id?.toString() || `temp-${index}`}
          renderItem={renderItem}
          contentContainerStyle={{ paddingBottom: 10 }}
        />
      )}
      {sending && <Text style={{ textAlign: "center", color: "#888", marginBottom: 5 }}>Enviando...</Text>}

      <View style={styles.inputContainer}>
        <TextInput style={styles.input} placeholder="Escribe un mensaje..." value={newMessage} onChangeText={setNewMessage} />
        <TouchableOpacity style={styles.button} onPress={enviarMensaje}>
          <Text style={styles.buttonText}>Enviar</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

export default ChatScreen;

const styles = StyleSheet.create({
  container: { flex: 1, padding: 10, backgroundColor: "#f3f6ff" },
  messageContainer: { flexDirection: "row", marginVertical: 4 },
  myContainer: { justifyContent: "flex-end" },
  otherContainer: { justifyContent: "flex-start" },
  message: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 15, maxWidth: "70%" },
  myMessage: { backgroundColor: "#4e91fc", alignSelf: "flex-end", borderTopRightRadius: 0 },
  otherMessage: { backgroundColor: "#e5e5ea", alignSelf: "flex-start", borderTopLeftRadius: 0 },
  user: { fontWeight: "600", marginBottom: 2, color: "#555", fontSize: 12 },
  comment: { color: "#000", fontSize: 14 },
  time: { fontSize: 10, color: "#888", marginTop: 4, alignSelf: "flex-end" },
  inputContainer: { flexDirection: "row", alignItems: "center", marginBottom: 15, paddingHorizontal: 5 },
  input: { flex: 1, borderWidth: 1, borderColor: "#ccc", borderRadius: 25, paddingVertical: 8, paddingHorizontal: 15, backgroundColor: "#fff", fontSize: 14 },
  button: { marginLeft: 8, backgroundColor: "#4e91fc", paddingVertical: 8, paddingHorizontal: 15, borderRadius: 25 },
  buttonText: { color: "#fff", fontWeight: "bold" },
});

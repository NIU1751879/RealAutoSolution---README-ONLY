import React from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { CampoExtra } from '@/lib/types/incidencias';

interface Props {
  campo: CampoExtra;
  valor: string | boolean | number;
  error?: string;
  onChange: (valor: string | boolean | number) => void;
}

export const CampoExtraComponent: React.FC<Props> = ({ campo, valor, error, onChange }) => {
  const renderInput = () => {
    switch (campo.tipo) {
      case 'boolean':
        return (
          <View style={styles.row}>
            {['Sí', 'No'].map((label, index) => {
              const isActive = valor === (index === 0);
              return (
                <TouchableOpacity
                  key={label}
                  onPress={() => onChange(index === 0)}
                  style={[styles.button, isActive ? styles.buttonActive : styles.buttonInactive]}
                >
                  <Text style={[styles.buttonText, isActive ? styles.textActive : styles.textInactive]}>
                    {label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        );

      case 'select':
        return (
          <View style={styles.row}>
            {campo.opciones?.map((opcion) => {
              const isActive = valor === opcion;
              return (
                <TouchableOpacity
                  key={opcion}
                  onPress={() => onChange(opcion)}
                  style={[styles.button, isActive ? styles.buttonActive : styles.buttonInactive]}
                >
                  <Text style={[styles.buttonText, isActive ? styles.textActive : styles.textInactive]}>
                    {opcion}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        );

      case 'number':
        return (
          <TextInput
            style={[styles.input, error && styles.inputError]}
            value={valor.toString()}
            onChangeText={(text) => onChange(text)}
            keyboardType="numeric"
            placeholder={campo.placeholder}
            placeholderTextColor="#999"
          />
        );

      default:
        return (
          <TextInput
            style={[styles.input, error && styles.inputError]}
            value={valor.toString()}
            onChangeText={(text) => onChange(text)}
            placeholder={campo.placeholder}
            placeholderTextColor="#999"
          />
        );
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>
        {campo.label}
        {campo.requerido && <Text style={styles.required}> *</Text>}
      </Text>
      {renderInput()}
      {error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    color: '#333',
  },
  required: {
    color: '#ef4444',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#fff',
  },
  inputError: {
    borderColor: '#ef4444',
  },
  errorText: {
    color: '#ef4444',
    fontSize: 14,
    marginTop: 4,
  },

  // 🔹 Contenedor flexible en filas
  // 🔹 Contenedor flexible en filas
row: {
  flexDirection: 'row',
  flexWrap: 'wrap',
  gap: 8,
},

// 🔹 Botones unificados y del mismo tamaño
button: {
  flexGrow: 1,
  minWidth: '30%', // mínimo 3 por fila
  paddingVertical: 12,
  borderRadius: 8,
  alignItems: 'center',
  justifyContent: 'center',
},
buttonActive: {
  backgroundColor: '#3b82f6',
},
buttonInactive: {
  backgroundColor: '#ffffff', // 🔹 Fondo blanco cuando inactivo
  borderWidth: 1,
  borderColor: '#3b82f6', // opcional, para remarcar el borde azul
},
buttonText: {
  fontSize: 16,
  fontWeight: '600',
},
textActive: {
  color: '#fff',
},
textInactive: {
  color: '#3b82f6', // 🔹 Texto azul cuando inactivo
},

});

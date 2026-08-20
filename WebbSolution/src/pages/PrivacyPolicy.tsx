import React, { useState } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { LanguageIcon } from '@heroicons/react/24/outline';
import '../styles/PrivacyPolicy.css';

export default function PrivacyPolicy() {
  const { language, setLanguage, t } = useLanguage();
  const [showLanguageMenu, setShowLanguageMenu] = useState(false);

  const handleLanguageChange = (lang: 'cat' | 'esp') => {
    setLanguage(lang);
    setShowLanguageMenu(false);
  };

  return (
    <div className="privacy-policy-container">
      <div className="privacy-policy-content">
        {/* Language Selector */}
        <div className="privacy-language-selector">
          <button 
            className="privacy-language-button"
            onClick={() => setShowLanguageMenu(!showLanguageMenu)}
            type="button"
            aria-label="Cambiar idioma"
          >
            <LanguageIcon style={{ width: '20px', height: '20px' }} />
            <span>{language.toUpperCase()}</span>
          </button>
          {showLanguageMenu && (
            <div className="privacy-language-menu">
              <button 
                className={`privacy-language-option ${language === 'cat' ? 'active' : ''}`}
                onClick={() => handleLanguageChange('cat')}
                type="button"
              >
                CAT
              </button>
              <button 
                className={`privacy-language-option ${language === 'esp' ? 'active' : ''}`}
                onClick={() => handleLanguageChange('esp')}
                type="button"
              >
                ESP
              </button>
            </div>
          )}
        </div>

        <h1>{t('privacy.title')}</h1>
        <p className="last-updated">{t('privacy.last_updated')}: 12 de noviembre de 2025</p>

        <section>
          <p>{t('privacy.intro')}</p>
        </section>

        <section>
          <h2>{t('privacy.interpretation.title')}</h2>
          <h3>{t('privacy.interpretation.subtitle')}</h3>
          <p>{t('privacy.interpretation.text')}</p>

          <h3>{t('privacy.definitions.title')}</h3>
          <p>{t('privacy.definitions.text')}</p>
          <ul>
            <li><strong>{t('privacy.definitions.account')}</strong> {t('privacy.definitions.account_desc')}</li>
            <li><strong>{t('privacy.definitions.application')}</strong> {t('privacy.definitions.application_desc')}</li>
            <li><strong>{t('privacy.definitions.company')}</strong> {t('privacy.definitions.company_desc')}</li>
            <li><strong>{t('privacy.definitions.country')}</strong> {t('privacy.definitions.country_desc')}</li>
            <li><strong>{t('privacy.definitions.device')}</strong> {t('privacy.definitions.device_desc')}</li>
            <li><strong>{t('privacy.definitions.personal_data')}</strong> {t('privacy.definitions.personal_data_desc')}</li>
            <li><strong>{t('privacy.definitions.service')}</strong> {t('privacy.definitions.service_desc')}</li>
            <li><strong>{t('privacy.definitions.service_provider')}</strong> {t('privacy.definitions.service_provider_desc')}</li>
            <li><strong>{t('privacy.definitions.usage_data')}</strong> {t('privacy.definitions.usage_data_desc')}</li>
            <li><strong>{t('privacy.definitions.you')}</strong> {t('privacy.definitions.you_desc')}</li>
          </ul>
        </section>

        <section>
          <h2>{t('privacy.collecting.title')}</h2>
          <h3>{t('privacy.collecting.personal_data')}</h3>
          <p>{t('privacy.collecting.personal_data_text')}</p>
          <ul>
            <li>{t('privacy.collecting.email')}</li>
            <li>{t('privacy.collecting.name')}</li>
            <li>{t('privacy.collecting.phone')}</li>
            <li>{t('privacy.collecting.address')}</li>
          </ul>

          <h3>{t('privacy.collecting.usage_data')}</h3>
          <p>{t('privacy.collecting.usage_data_text')}</p>

          <h3>{t('privacy.collecting.application_data')}</h3>
          <p>{t('privacy.collecting.application_data_text')}</p>
        </section>

        <section>
          <h2>{t('privacy.use.title')}</h2>
          <p>{t('privacy.use.text')}</p>
          <ul>
            <li>{t('privacy.use.provide')}</li>
            <li>{t('privacy.use.account')}</li>
            <li>{t('privacy.use.contact')}</li>
            <li>{t('privacy.use.news')}</li>
            <li>{t('privacy.use.requests')}</li>
            <li>{t('privacy.use.other')}</li>
          </ul>
        </section>

        <section>
          <h2>{t('privacy.sharing.title')}</h2>
          <p>{t('privacy.sharing.text')}</p>
          <ul>
            <li>{t('privacy.sharing.service_providers')}</li>
            <li>{t('privacy.sharing.business_transfers')}</li>
            <li>{t('privacy.sharing.affiliates')}</li>
            <li>{t('privacy.sharing.business_partners')}</li>
            <li>{t('privacy.sharing.other_users')}</li>
            <li>{t('privacy.sharing.consent')}</li>
          </ul>
        </section>

        <section>
          <h2>{t('privacy.retention.title')}</h2>
          <p>{t('privacy.retention.text')}</p>
        </section>

        <section>
          <h2>{t('privacy.transfer.title')}</h2>
          <p>{t('privacy.transfer.text')}</p>
        </section>

        <section>
          <h2>{t('privacy.delete.title')}</h2>
          <p>{t('privacy.delete.text')}</p>
        </section>

        <section>
          <h2>{t('privacy.disclosure.title')}</h2>
          <h3>{t('privacy.disclosure.business')}</h3>
          <p>{t('privacy.disclosure.business_text')}</p>
          <h3>{t('privacy.disclosure.law')}</h3>
          <p>{t('privacy.disclosure.law_text')}</p>
        </section>

        <section>
          <h2>{t('privacy.security.title')}</h2>
          <p>{t('privacy.security.text')}</p>
        </section>

        <section>
          <h2>{t('privacy.children.title')}</h2>
          <p>{t('privacy.children.text')}</p>
        </section>

        <section>
          <h2>{t('privacy.links.title')}</h2>
          <p>{t('privacy.links.text')}</p>
        </section>

        <section>
          <h2>{t('privacy.changes.title')}</h2>
          <p>{t('privacy.changes.text')}</p>
        </section>

        <section>
          <h2>{t('privacy.contact.title')}</h2>
          <p>{t('privacy.contact.text')}</p>
          <ul>
            <li>{t('privacy.contact.website')}: <a href="https://www.cafur.es/" target="_blank" rel="noopener noreferrer">https://www.cafur.es/</a></li>
            <li>{t('privacy.contact.phone')}: (+34) 93 318 23 74</li>
          </ul>
        </section>
      </div>
    </div>
  );
}


import { Card, Button } from 'react-bootstrap'
import { useTranslation } from 'react-i18next'
import { getLang, getTheme } from '../lib/storage'

export default function SettingsPage(props: { onToggleTheme: () => void, onSetLang: (lang: 'en'|'ar') => void }){
  const { t, i18n } = useTranslation()
  const theme = getTheme()
  const lang = getLang()

  return (
    <Card className="glass2 border-0" style={{ borderRadius: 22 }}>
      <Card.Body className="p-3 p-md-4">
        <div className="smallcaps soft-muted">{t('settings')}</div>
        <div style={{ fontWeight: 900, fontSize: 20 }}>Preferences</div>

        <div className="mt-3 d-flex flex-wrap gap-2">
          <Button style={{ borderRadius: 14, fontWeight: 800 }} variant="outline-secondary" onClick={props.onToggleTheme}>
            {t('theme')}: {theme === 'dark' ? t('dark') : t('light')}
          </Button>

          <Button style={{ borderRadius: 14, fontWeight: 800 }} variant="outline-secondary" onClick={() => props.onSetLang(i18n.language === 'ar' ? 'en' : 'ar')}>
            {t('language')}: {i18n.language === 'ar' ? t('arabic') : t('english')}
          </Button>
        </div>

        <Card className="mt-3 brand-gradient border-0" style={{ borderRadius: 18 }}>
          <Card.Body>
            <div style={{ fontWeight: 900 }}>Demo Notes</div>
            <div className="soft-muted small mt-1">
              This ZIP is a fully working front-end dashboard (React + Bootstrap) with bilingual (English/Arabic) + RTL, and dark/light modes.
              Data is stored in your browser for demo. To make it company-wide for 500+ employees with multiple admins, connect it to a backend (API + database + file storage).
            </div>
          </Card.Body>
        </Card>
      </Card.Body>
    </Card>
  )
}

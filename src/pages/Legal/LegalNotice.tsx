import { MarketingLayout } from '../../components/Marketing/MarketingLayout';
import { LegalLayout } from '../../components/Marketing/primitives';

export default function LegalNotice() {
  return (
    <MarketingLayout title="Aviso legal">
      <LegalLayout title="Aviso legal" updated="13 de junio de 2026">
        <p>En cumplimiento del artículo 10 de la Ley 34/2002, de 11 de julio, de Servicios de la Sociedad de la Información y de Comercio Electrónico (LSSI-CE), se informa:</p>

        <h2>Titular del sitio web</h2>
        <p>TRACE by ETX</p>
        <p>Email de contacto: soporte@traceetx.com</p>
        <p>Dirección: [completar con tu dirección fiscal]</p>
        <p>NIF/CIF: [completar]</p>

        <h2>Aceptación</h2>
        <p>El acceso y uso del sitio implica la aceptación de las condiciones recogidas en este aviso legal, en la política de privacidad y en la política de cookies.</p>
      </LegalLayout>
    </MarketingLayout>
  );
}

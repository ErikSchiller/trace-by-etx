/**
 * Legal pages. They describe what TRACE does today: no server of our own, no
 * payments, no analytics. Review them BEFORE switching on cloud sync, payments,
 * emails or analytics, and change `date`.
 *
 * Each section is [heading, ...paragraphs]. In a paragraph, the text before "|"
 * is bold. "@contact" and "@owner" are filled from config/social.ts.
 * Prices and limits come from config/plans.ts.
 */
type Doc = { title: string; intro: string[]; sec: string[][] };
interface Legal { date: string; contact: string; noContact: string; owner: string[]; noOwner: string; terms: Doc; privacy: Doc; cookies: Doc; notice: Doc }

export const legalEs: { pub: { legal: Legal } } = {
  pub: { legal: {
    date: '26 de diciembre de 2026',
    contact: 'Puedes escribirnos a', noContact: 'Estamos preparando el correo de contacto. Lo publicaremos en esta página antes de activar los pagos.',
    owner: ['Titular', 'Dirección', 'NIF'], noOwner: 'Los datos identificativos del titular están pendientes de completar. Los publicaremos en esta página antes de activar los pagos.',
    terms: {
      title: 'Términos y condiciones',
      intro: ['Estos términos explican cómo funciona TRACE by ETX hoy y qué puedes esperar de nosotros. Al usar TRACE los aceptas.'],
      sec: [
        ['1. Qué es TRACE', 'TRACE by ETX es un journal de trading operado desde España. Sirve para registrar tus operaciones, analizarlas y seguir tus cuentas de fondeo.', 'Es una herramienta educativa y de análisis personal. No es asesoramiento financiero, no recomienda inversiones y no da señales de trading.'],
        ['2. Tu cuenta', 'Para usar TRACE debes tener al menos 18 años.', 'Tu cuenta se crea y se guarda solo en el navegador del dispositivo que usas. No podemos verla, recuperarla ni restablecer tu contraseña. Tampoco puedes entrar con ella desde otro dispositivo.', 'Cualquier persona con acceso a tu dispositivo y a tu navegador podría llegar a tus datos. No uses una contraseña que ya utilices en otro servicio.'],
        ['3. Tus datos y tus copias', 'Tus operaciones, notas y ajustes se guardan en tu navegador. Si borras los datos del navegador, cambias de dispositivo o usas una ventana privada, se pierden y no podemos recuperarlos.', 'La exportación de copias en CSV y JSON está incluida en Pro.'],
        ['4. Planes y precios', 'Gratis:| 0 €, con un máximo de {{trades}} operaciones al mes y {{folders}} colecciones en el Notebook.', 'Pro:| {{proM}} al mes, o {{proY}} al año.', 'Pro AI:| {{aiM}} al mes, o {{aiY}} al año. Incluirá TRACE IA cuando esté disponible, prevista para principios de 2027.', 'Founder:| pago único de {{fnd}}, limitado a {{places}} plazas. Da acceso a Pro AI mientras exista el servicio.', 'La página de precios detalla qué incluye cada plan y señala lo que todavía no está disponible.'],
        ['5. Pagos', 'Los pagos todavía no están activos.| Hoy no cobramos nada ni pedimos datos de pago, aunque elijas un plan de pago dentro de la app. Esa elección no te obliga a contratarlo después.', 'Cuando los activemos, actualizaremos estos términos y tendrás que aceptar el precio y las condiciones antes de cualquier cobro. A partir de entonces se aplicará lo siguiente.', 'Renovación:| las suscripciones mensuales y anuales se renovarán al final de cada periodo hasta que las canceles. Podrás cancelar en cualquier momento desde Ajustes, en Plan y facturación, y conservarás el acceso hasta el final del periodo pagado.', 'Reembolsos:| podrás pedir el reembolso completo durante los 14 días naturales siguientes a tu primera compra. Founder también lo incluye. Pasado ese plazo no se reembolsan los periodos ya iniciados, salvo que la ley diga otra cosa.'],
        ['6. Uso aceptable', 'No puedes usar TRACE para actividades ilegales, intentar dañar el servicio, saltarte sus medidas de seguridad ni hacerte pasar por otra persona.'],
        ['7. Propiedad intelectual', 'El software, la marca, los logos y los contenidos de TRACE son de TRACE by ETX. Tus operaciones, notas e imágenes son tuyas.'],
        ['8. Riesgo del trading', 'Operar conlleva riesgo de perder todo el capital invertido. Los resultados que ves son los de tus propias operaciones y no garantizan resultados futuros. Las simulaciones y puntuaciones son estimaciones. Solo tú eres responsable de tus decisiones.', 'Las cifras de la demo de la portada son datos de ejemplo.'],
        ['9. Prop firms, brokers y enlaces de afiliado', 'TRACE es independiente de las prop firms y los brokers que se mencionan. Sus nombres y marcas son de sus propietarios.', 'Algunos enlaces y códigos de descuento son de afiliado: si compras con ellos podemos recibir una comisión. Las compras se rigen por las condiciones de cada firma.'],
        ['10. Disponibilidad y responsabilidad', 'TRACE está en desarrollo y se ofrece tal cual. Puede tener errores, cambiar o dejar de estar disponible en algún momento.', 'En la medida que permita la ley, no respondemos de daños indirectos, de ganancias perdidas ni de la pérdida de datos guardados en tu navegador. Nada de esto limita los derechos que la ley te reconoce como consumidor.'],
        ['11. Dejar de usar TRACE', 'Puedes dejar de usar TRACE cuando quieras. En Ajustes, en Zona de peligro, puedes borrar tus operaciones y notas. Para borrar también tu cuenta y el resto de datos, elimina los datos de este sitio desde la configuración de tu navegador.'],
        ['12. Cambios', 'Podemos actualizar estos términos. Publicaremos aquí la nueva versión con su fecha.'],
        ['13. Ley aplicable', 'Se aplica la ley española. Si eres consumidor, puedes acudir a los tribunales de tu domicilio y conservas la protección de la normativa de tu país de residencia.'],
        ['14. Contacto', '@contact'],
      ],
    },
    privacy: {
      title: 'Política de privacidad',
      intro: ['En resumen: lo que escribes en TRACE se queda en tu navegador. No tenemos una base de datos con tus operaciones, no usamos analítica y no vendemos datos.'],
      sec: [
        ['1. Responsable', 'TRACE by ETX, operado desde España. Los datos del titular están en el aviso legal.', '@contact'],
        ['2. Datos que se guardan en tu dispositivo', 'Cuenta:| nombre, email, contraseña, foto si la añades y las respuestas de bienvenida.', 'Trading:| operaciones, capturas, notas, Daily Flow, objetivos, cuentas de fondeo, costes y payouts.', 'Ajustes:| idioma, aspecto, color, filtros y preferencias de pantalla.', 'Todo esto se guarda en el almacenamiento local de tu navegador. No se envía a TRACE y no podemos verlo.'],
        ['3. Datos que tratan otros proveedores', 'Vercel:| aloja la web. Como cualquier servidor web, recibe tu dirección IP, el navegador que usas y las páginas que pides, para poder mostrártelas y proteger el servicio.', 'Google Fonts:| al entrar en la app se descargan de Google las letras de las PnL Cards, y Google recibe tu dirección IP y los datos de tu navegador. Las páginas públicas no lo usan.', 'Imágenes externas:| si pegas en el Notebook la dirección de una imagen de otra web, tu navegador la pedirá a esa web.', 'Vercel y Google pueden tratar datos fuera del Espacio Económico Europeo, con las garantías que describen en sus propias políticas.'],
        ['4. Para qué y con qué base legal', 'El alojamiento y las letras se usan para prestarte el servicio que pides y por nuestro interés legítimo en que funcione y sea seguro. No hacemos perfiles ni tomamos decisiones automatizadas sobre ti.'],
        ['5. Lo que hoy no hacemos', 'No procesamos pagos ni pedimos datos de tarjeta. No enviamos correos. No usamos analítica, publicidad ni rastreadores. No enviamos datos a ningún proveedor de inteligencia artificial.', 'Si añadimos alguna de estas cosas, actualizaremos esta política antes de activarla y pediremos tu consentimiento cuando haga falta.'],
        ['6. Cuánto tiempo se conservan', 'Los datos de tu dispositivo permanecen hasta que los borras tú, o hasta que tu navegador los elimina. Los registros técnicos de Vercel y Google se conservan según sus políticas.'],
        ['7. Seguridad', 'La web usa una conexión cifrada (HTTPS). Los datos guardados en tu navegador no están cifrados, y tampoco la contraseña: están tan protegidos como tu propio dispositivo. Usa una contraseña que no emplees en ningún otro sitio y no guardes información sensible en un ordenador compartido.'],
        ['8. Tus derechos', 'Tienes derecho a acceder a tus datos, corregirlos, borrarlos, llevártelos, limitar su uso y oponerte a él. Como están en tu dispositivo, puedes verlos, cambiarlos y borrarlos tú directamente. La exportación en CSV y JSON está incluida en Pro.', 'Si crees que no hemos tratado bien tus datos, puedes reclamar ante la Agencia Española de Protección de Datos (aepd.es).'],
        ['9. Menores', 'TRACE es solo para mayores de 18 años.'],
        ['10. Cambios', 'Publicaremos aquí cualquier cambio con su fecha.'],
      ],
    },
    cookies: {
      title: 'Política de cookies',
      intro: ['TRACE no usa cookies propias. Usa el almacenamiento local de tu navegador, que cumple una función parecida: recordar cosas en tu dispositivo.'],
      sec: [
        ['1. Qué guardamos en tu navegador', 'Necesario:| tu cuenta y tu sesión, tus operaciones, notas y demás datos de la app, y tu respuesta al aviso de cookies. Sin esto TRACE no puede funcionar.', 'Preferencias:| idioma, aspecto, color, filtros, orden de los paneles y avisos que ya has cerrado.'],
        ['2. Lo que no usamos', 'No usamos cookies de análisis, de publicidad ni de seguimiento. El aviso te deja indicar si aceptarías cookies de análisis en el futuro. Si llegamos a usarlas, te lo volveremos a preguntar antes.'],
        ['3. Servicios de terceros', 'Dentro de la app se descargan letras de Google Fonts. Google recibe tu dirección IP, pero ese servicio no guarda cookies en tu navegador.', 'Si abres un enlace a otra web, como una prop firm o una red social, se aplica la política de esa web.'],
        ['4. Cuánto dura', 'Lo guardado permanece hasta que lo borras. Cerrar la sesión no borra tus datos.'],
        ['5. Cómo borrarlo', 'Puedes eliminar los datos de este sitio desde la configuración de tu navegador. Ten en cuenta que así borras también tu cuenta, tus operaciones y tus notas, y que no podemos recuperarlas.'],
        ['6. Contacto', '@contact'],
      ],
    },
    notice: {
      title: 'Aviso legal',
      intro: ['Información sobre este sitio según el artículo 10 de la Ley 34/2002, de Servicios de la Sociedad de la Información y de Comercio Electrónico.'],
      sec: [
        ['Titular del sitio', 'TRACE by ETX, operado desde España.', '@owner'],
        ['Contacto', '@contact'],
        ['Actividad', 'Journal de trading en línea. TRACE no es una empresa de servicios de inversión, no ofrece asesoramiento financiero y no está vinculado a las prop firms ni a los brokers que menciona.'],
        ['Condiciones', 'El uso del sitio se rige por los términos y condiciones, la política de privacidad y la política de cookies.'],
      ],
    },
  } },
};

export const legalEn: typeof legalEs = {
  pub: { legal: {
    date: '26 December 2026',
    contact: 'You can write to us at', noContact: 'We are setting up the contact email. We will publish it on this page before payments go live.',
    owner: ['Owner', 'Address', 'Tax ID'], noOwner: "The owner's identification details are still to be completed. We will publish them on this page before payments go live.",
    terms: {
      title: 'Terms and conditions',
      intro: ['These terms explain how TRACE by ETX works today and what you can expect from us. By using TRACE you accept them.', 'This is a translation. If it differs from the Spanish version, the Spanish version applies.'],
      sec: [
        ['1. What TRACE is', 'TRACE by ETX is a trading journal run from Spain. It lets you log your trades, analyse them and follow your funded accounts.', 'It is an educational tool for personal analysis. It is not financial advice, it does not recommend investments and it does not give trading signals.'],
        ['2. Your account', 'You must be at least 18 years old to use TRACE.', 'Your account is created and stored only in the browser of the device you use. We cannot see it, recover it or reset your password. You cannot sign in to it from another device either.', 'Anyone with access to your device and browser could reach your data. Do not use a password you already use elsewhere.'],
        ['3. Your data and your backups', 'Your trades, notes and settings are stored in your browser. If you clear your browser data, change device or use a private window, they are lost and we cannot recover them.', 'Exporting copies in CSV and JSON is included in Pro.'],
        ['4. Plans and prices', 'Free:| €0, with up to {{trades}} trades a month and {{folders}} Notebook collections.', 'Pro:| {{proM}} a month, or {{proY}} a year.', 'Pro AI:| {{aiM}} a month, or {{aiY}} a year. It will include TRACE IA when it is available, planned for early 2027.', 'Founder:| a single payment of {{fnd}}, limited to {{places}} places. It gives access to Pro AI for as long as the service exists.', 'The pricing page details what each plan includes and marks what is not available yet.'],
        ['5. Payments', 'Payments are not live yet.| Today we charge nothing and ask for no payment details, even if you choose a paid plan inside the app. That choice does not commit you to buying it later.', 'When we switch them on, we will update these terms and you will have to accept the price and conditions before any charge. From then on, the following will apply.', 'Renewal:| monthly and yearly subscriptions will renew at the end of each period until you cancel. You will be able to cancel at any time from Settings, under Plan & billing, and will keep access until the end of the period you paid for.', 'Refunds:| you will be able to ask for a full refund within 14 calendar days of your first purchase. This includes Founder. After that, periods already started are not refunded unless the law says otherwise.'],
        ['6. Acceptable use', 'You may not use TRACE for illegal activities, try to harm the service, get around its security measures or impersonate someone else.'],
        ['7. Intellectual property', 'The software, brand, logos and content of TRACE belong to TRACE by ETX. Your trades, notes and images are yours.'],
        ['8. Trading risk', 'Trading carries the risk of losing all the capital you invest. The results you see are those of your own trades and do not guarantee future results. Simulations and scores are estimates. You alone are responsible for your decisions.', 'The figures in the demo on the home page are sample data.'],
        ['9. Prop firms, brokers and affiliate links', 'TRACE is independent of the prop firms and brokers it mentions. Their names and trademarks belong to their owners.', 'Some links and discount codes are affiliate ones: if you buy with them we may receive a commission. Purchases are governed by the terms of each firm.'],
        ['10. Availability and liability', 'TRACE is in development and is provided as is. It may have errors, change or become unavailable at some point.', 'As far as the law allows, we are not liable for indirect damages, lost profits or the loss of data stored in your browser. None of this limits the rights the law gives you as a consumer.'],
        ['11. Leaving TRACE', 'You can stop using TRACE whenever you want. In Settings, under Danger zone, you can erase your trades and notes. To erase your account and the rest of your data too, delete the data of this site from your browser settings.'],
        ['12. Changes', 'We may update these terms. We will publish the new version here with its date.'],
        ['13. Governing law', 'Spanish law applies. If you are a consumer, you can go to the courts where you live and you keep the protection of the rules of your country of residence.'],
        ['14. Contact', '@contact'],
      ],
    },
    privacy: {
      title: 'Privacy policy',
      intro: ['In short: what you write in TRACE stays in your browser. We have no database of your trades, we use no analytics and we do not sell data.', 'This is a translation. If it differs from the Spanish version, the Spanish version applies.'],
      sec: [
        ['1. Who is responsible', "TRACE by ETX, run from Spain. The owner's details are in the legal notice.", '@contact'],
        ['2. Data stored on your device', 'Account:| name, email, password, photo if you add one and your welcome answers.', 'Trading:| trades, screenshots, notes, Daily Flow, goals, funded accounts, costs and payouts.', 'Settings:| language, look, colour, filters and display preferences.', 'All of this is kept in the local storage of your browser. It is not sent to TRACE and we cannot see it.'],
        ['3. Data handled by other providers', 'Vercel:| hosts the website. Like any web server, it receives your IP address, the browser you use and the pages you ask for, so it can show them to you and protect the service.', 'Google Fonts:| when you enter the app, the typefaces for the PnL Cards are downloaded from Google, and Google receives your IP address and browser details. The public pages do not use it.', 'External images:| if you paste the address of an image from another website into the Notebook, your browser will ask that website for it.', 'Vercel and Google may process data outside the European Economic Area, under the safeguards described in their own policies.'],
        ['4. Why, and on what legal basis', 'Hosting and typefaces are used to provide the service you ask for, and because we have a legitimate interest in it working and being secure. We do no profiling and make no automated decisions about you.'],
        ['5. What we do not do today', 'We do not process payments or ask for card details. We do not send emails. We use no analytics, advertising or trackers. We send no data to any artificial intelligence provider.', 'If we add any of this, we will update this policy before switching it on and ask for your consent where needed.'],
        ['6. How long it is kept', 'Data on your device stays until you delete it, or until your browser removes it. The technical logs of Vercel and Google are kept according to their policies.'],
        ['7. Security', 'The website uses an encrypted connection (HTTPS). The data stored in your browser is not encrypted, and neither is the password: it is as protected as your own device. Use a password you use nowhere else and do not keep sensitive information on a shared computer.'],
        ['8. Your rights', 'You have the right to access, correct, delete and take your data with you, to limit its use and to object to it. As it is on your device, you can see, change and delete it yourself. CSV and JSON export is included in Pro.', 'If you think we have not handled your data properly, you can complain to the Spanish Data Protection Agency (aepd.es).'],
        ['9. Minors', 'TRACE is only for people over 18.'],
        ['10. Changes', 'We will publish any change here with its date.'],
      ],
    },
    cookies: {
      title: 'Cookie policy',
      intro: ['TRACE sets no cookies of its own. It uses the local storage of your browser, which does a similar job: remembering things on your device.', 'This is a translation. If it differs from the Spanish version, the Spanish version applies.'],
      sec: [
        ['1. What we store in your browser', 'Necessary:| your account and session, your trades, notes and other app data, and your answer to the cookie notice. TRACE cannot work without this.', 'Preferences:| language, look, colour, filters, panel order and notices you have already closed.'],
        ['2. What we do not use', 'We use no analytics, advertising or tracking cookies. The notice lets you say whether you would accept analytics cookies in the future. If we ever use them, we will ask you again first.'],
        ['3. Third-party services', 'Inside the app, typefaces are downloaded from Google Fonts. Google receives your IP address, but that service stores no cookies in your browser.', 'If you open a link to another website, such as a prop firm or a social network, the policy of that website applies.'],
        ['4. How long it lasts', 'What is stored stays until you delete it. Signing out does not erase your data.'],
        ['5. How to delete it', 'You can delete the data of this site from your browser settings. Bear in mind that this also deletes your account, your trades and your notes, and that we cannot recover them.'],
        ['6. Contact', '@contact'],
      ],
    },
    notice: {
      title: 'Legal notice',
      intro: ['Information about this site under article 10 of Spanish Law 34/2002 on Information Society Services and Electronic Commerce.', 'This is a translation. If it differs from the Spanish version, the Spanish version applies.'],
      sec: [
        ['Owner of the site', 'TRACE by ETX, run from Spain.', '@owner'],
        ['Contact', '@contact'],
        ['Activity', 'Online trading journal. TRACE is not an investment firm, does not offer financial advice and is not linked to the prop firms or brokers it mentions.'],
        ['Conditions', 'Use of the site is governed by the terms and conditions, the privacy policy and the cookie policy.'],
      ],
    },
  } },
};

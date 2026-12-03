import type { Dictionary } from './localize.ts';

/**
 * Italian translations of the `data-i18n` keys in index.html and docs/index.html.
 * Values are HTML (inner content, or an attribute value for `data-i18n-<attr>`).
 * The build fails on a missing key and on a key no page uses any more.
 * Code samples stay in English; relative links are written as in the English page.
 */
export const it: Dictionary = {
  // Shared
  'common.skip': 'Vai al contenuto',
  'common.home': 'DeadParallax, home',
  'common.menu': 'Menu',
  'common.navMain': 'Principale',
  'common.navFooter': 'Piè di pagina',
  'common.language': 'Lingua',
  'common.attrsUsed': 'Attributi usati',
  'common.copy': 'Copia',
  'common.loading': 'Caricamento…',
  'common.github': 'DeadParallax su GitHub',
  'nav.demos': 'Demo',
  'nav.performance': 'Prestazioni',
  'nav.install': 'Installazione',
  'nav.docs': 'Documentazione',
  'nav.download': 'Scarica',
  'footer.text': 'Parallax senza dipendenze · Licenza MIT · Illustrazioni originali generate per questo sito.',
  'footer.docs': 'Documentazione',

  // Home
  'meta.title': 'DeadParallax — parallax che non pesa quasi nulla',
  'meta.description': 'DeadParallax è una libreria di parallax senza dipendenze: un tag script, una classe, quattro data-attribute. {{dp:gzip}} KB con gzip.',
  'hero.badge': '<strong>{{dp:raw}} KB</strong> minificato · zero dipendenze',
  'hero.title': 'Parallax che non pesa <span class="hero__accent">quasi nulla.</span>',
  'hero.lead':
    'Un tag script, una classe, quattro data-attribute. DeadParallax muove immagini e sfondi CSS con un unico ciclo di animazione condiviso — e non lavora affatto quando nulla si muove.',
  'hero.ctaDemos': 'Guarda le demo',
  'hero.ctaDocs': 'Leggi la documentazione',
  'hero.snippetTitle': 'Questa è l’intera API',

  'demos.title': 'Cinque modi di muovere un’immagine.',
  'demos.lead': 'Ogni effetto in questa pagina è il file di produzione che legge semplici attributi HTML. Scorri lentamente.',
  'demos.vertical.title': 'Immagine verticale',
  'demos.vertical.text':
    'Il comportamento predefinito. L’immagine viene ingrandita dentro una cornice che la ritaglia e si sposta sull’asse Y in senso opposto allo scroll: scorrendo verso il basso sale dentro la cornice, così sembra muoversi più veloce del contenuto attorno.',
  'demos.vertical.alt': 'Skyline notturno stilizzato sotto un cielo rosso a retino',
  'demos.horizontal.title': 'Immagine orizzontale',
  'demos.horizontal.text': 'Stesso scroll verticale della pagina, asse diverso: l’immagine scorre di lato. La pagina invece non scorre mai in orizzontale.',
  'demos.horizontal.alt': 'Panorama di creste sovrapposte e lune rosse a retino',
  'demos.bg.tag': '03 · Sfondo CSS',
  'demos.bg.title': 'Si muove solo lo sfondo.',
  'demos.bg.text':
    'Questa sezione è un semplice <code>div</code> con un <code>background-image</code> CSS. DeadParallax muove l’immagine su un proprio layer dietro al contenuto — questa card, il testo e il pulsante restano esattamente nella loro posizione.',
  'demos.bg.link': 'Come funziona la modalità sfondo',
  'demos.multi.eyebrow': '04 · Più elementi',
  'demos.multi.title': 'Sei elementi, un solo ciclo.',
  'demos.multi.lead': 'Ogni riquadro ha orientamento, scala, delay ed easing propri. Condividono un unico frame di animazione, e vengono misurati solo quelli vicini al viewport.',
  'demos.combos.eyebrow': '05 · Scala × delay',
  'demos.combos.title': 'Stessa immagine, tre personalità.',
  'demos.combos.lead':
    '<code>data-dp-scale</code> stabilisce quanto può spostarsi l’immagine; <code>data-dp-delay</code> e <code>data-dp-easing</code> come recupera la posizione. Scorri e fermati per sentire la differenza.',
  'demos.combos.subtle': 'Leggero',
  'demos.combos.smooth': 'Morbido',
  'demos.combos.heavy': 'Pesante',

  'perf.eyebrow': 'Prestazioni',
  'perf.title': 'Così piccola da dimenticarla. Così silenziosa da non notarla mai.',
  'perf.lead': 'Le dimensioni qui sotto vengono misurate da <code>dist/deadparallax.min.js</code> a ogni build del sito.',
  'perf.minified': 'Minificato',
  'perf.minifiedNote': '{{dp:raw-bytes}} byte, un unico file auto-eseguibile.',
  'perf.deps': 'Dipendenze a runtime',
  'perf.depsNote': 'Nessun import, nessun polyfill, nessuna variabile globale.',
  'perf.modes': 'Tipi di elemento',
  'perf.modesNote': 'Elementi <code>&lt;img&gt;</code> e immagini di sfondo CSS.',
  'perf.loop': 'Ciclo di animazione condiviso',
  'perf.loopNote': 'Un solo <code>requestAnimationFrame</code> anima tutti gli elementi.',
  'perf.idle': 'Frame a riposo',
  'perf.idleNote': 'Il ciclo si ferma quando tutto si è assestato — verificato dalla suite E2E.',
  'perf.prop': 'Proprietà animata',
  'perf.propNote': 'A ogni frame cambia solo <code>transform</code>, e tutte le letture avvengono prima di qualsiasi scrittura.',

  'pg.title': 'Gira le manopole. Copia l’HTML.',
  'pg.lead': 'I controlli cambiano solo gli attributi <code>data-*</code> dell’elemento. Scorri dentro l’anteprima (o la pagina) per vedere il risultato.',
  'pg.previewLabel': 'Anteprima scorrevole',
  'pg.scrollDown': '↓ Scorri dentro l’anteprima ↓',
  'pg.scrollUp': '↑ E torna su ↑',
  'pg.alt': 'Sole rosso a retino su uno skyline scuro',
  'pg.orientation': 'Orientamento <code>data-dp-orientation</code>',
  'pg.vertical': 'Verticale',
  'pg.horizontal': 'Orizzontale',
  'pg.scale': 'Scala <code>data-dp-scale</code>',
  'pg.delay': 'Delay <code>data-dp-delay</code>',
  'pg.easing': 'Easing <code>data-dp-easing</code>',
  'pg.hint': 'Ha effetto solo quando il delay è maggiore di 0.',
  'pg.reset': 'Ripristina i valori predefiniti',
  'pg.codeTitle': 'HTML generato — letto dall’elemento reale',

  'install.eyebrow': 'Installazione',
  'install.title': 'Un file. Un tag. Fatto.',
  'install.lead': 'Nessun package manager, bundler o codice di inizializzazione.',
  'install.download.title': 'Scarica il file',
  'install.download.text': 'Un unico script minificato e auto-eseguibile — {{dp:raw}} KB, {{dp:gzip}} KB con gzip.',
  'install.download.button': 'Scarica deadparallax.min.js',
  'install.download.raw': 'Apri il file grezzo',
  'install.script.title': 'Aggiungi il tag script',
  'install.script.text': 'In qualsiasi punto della pagina. Si consiglia <code>defer</code>.',
  'install.markup.title': 'Marca i tuoi elementi',
  'install.markup.text': 'Aggiungi la classe. Gli attributi sono facoltativi — i valori predefiniti sono sensati.',
  'install.file.title': 'Il file vero',
  'install.file.text':
    'Questo visualizzatore carica lo stesso identico <code>deadparallax.min.js</code> che gira in questa pagina e che il pulsante di download distribuisce. Niente qui è una copia mantenuta a mano.',
  'install.file.caption': 'dist/deadparallax.min.js · {{dp:raw-bytes}} byte',

  // Docs
  'docs.meta.title': 'Documentazione — DeadParallax',
  'docs.meta.description': 'Come integrare DeadParallax: installazione, parallax su immagini e sfondi CSS, tutti i data-attribute, prestazioni, compatibilità e accessibilità.',
  'docs.nav.summary': 'In questa pagina',
  'docs.nav.label': 'Documentazione',
  'docs.nav.introduction': 'Introduzione',
  'docs.nav.installation': 'Installazione',
  'docs.nav.image': 'Elementi immagine',
  'docs.nav.background': 'Sfondi CSS',
  'docs.nav.orientation': 'Orientamento',
  'docs.nav.scale': 'Scala',
  'docs.nav.delay': 'Delay',
  'docs.nav.easing': 'Easing',
  'docs.nav.multiple': 'Più elementi',
  'docs.nav.performance': 'Prestazioni',
  'docs.nav.compatibility': 'Compatibilità browser',
  'docs.nav.accessibility': 'Accessibilità',
  'docs.nav.troubleshooting': 'Risoluzione dei problemi',
  'docs.eyebrow': 'Documentazione · v1.0',
  'docs.title': 'Tutto ciò che serve, niente di superfluo.',
  'docs.lead':
    'DeadParallax si configura interamente in HTML. Questa pagina copre ogni attributo, entrambi i tipi di elemento e tutti i casi limite — non dovrai mai leggere il sorgente della libreria.',
  'docs.example': 'Esempio',

  'docs.intro.title': 'Introduzione',
  'docs.intro.text':
    'DeadParallax aggiunge un effetto parallax guidato dallo scroll a immagini e sfondi CSS. È un unico file auto-eseguibile di {{dp:raw}} KB ({{dp:gzip}} KB con gzip), senza dipendenze. Al caricamento della pagina trova ogni elemento con la classe <code>deadparallax</code> e lo anima; gli elementi si configurano con quattro attributi <code>data-*</code> facoltativi.',
  'docs.intro.list': `
            <li><strong>Nessun JavaScript da scrivere.</strong> Nessun import, nessun costruttore, nessuna chiamata a <code>init()</code>, nulla aggiunto a <code>window</code>.</li>
            <li><strong>Due tipi di elemento.</strong> Elementi <code>&lt;img&gt;</code> e qualsiasi elemento con un <code>background-image</code> CSS.</li>
            <li><strong>Due assi.</strong> Movimento verticale o orizzontale, entrambi guidati dal normale scroll verticale.</li>
            <li><strong>Un’animazione che ignora il monitor.</strong> L’inseguimento facoltativo si comporta allo stesso modo a 60, 120 o 144 Hz.</li>
            <li><strong>Silenziosa per progetto.</strong> Un unico ciclo di animazione condiviso che si ferma del tutto quando nulla si muove.</li>
          `,
  'docs.intro.snippet': 'L’integrazione più piccola possibile',

  'docs.installation.title': 'Installazione',
  'docs.installation.text':
    'Scarica <a href="../deadparallax.min.js" download>deadparallax.min.js</a>, mettilo insieme agli altri file statici e richiamalo con un normale tag script. Questa è tutta la configurazione.',
  'docs.installation.snippet': 'Consigliato: head + defer',
  'docs.installation.placements': 'Funzionano anche altre posizioni — quando serve, la libreria aspetta che il documento sia stato analizzato:',
  'docs.installation.table': `
                <thead>
                  <tr><th>Posizione</th><th>Comportamento</th></tr>
                </thead>
                <tbody>
                  <tr><td><code>&lt;head&gt;</code> + <code>defer</code></td><td>Parte dopo il parsing, prima di <code>DOMContentLoaded</code>. Consigliato.</td></tr>
                  <tr><td><code>&lt;head&gt;</code>, senza attributi</td><td>Aspetta <code>DOMContentLoaded</code>, poi si inizializza.</td></tr>
                  <tr><td>Fine del <code>&lt;body&gt;</code></td><td>Si inizializza subito.</td></tr>
                  <tr><td><code>async</code></td><td>Funziona; si inizializza appena sono pronti sia lo script sia il DOM.</td></tr>
                </tbody>
              `,
  'docs.installation.callout':
    '<strong>Scansione statica.</strong> Gli elementi vengono raccolti una sola volta, all’avvio della libreria. Gli elementi inseriti dopo (per esempio da un router lato client) non vengono considerati. Le modifiche agli attributi degli elementi presenti all’avvio <em>vengono</em> invece applicate dal vivo.',
  'docs.installation.empty':
    'Se una pagina non contiene elementi <code>.deadparallax</code>, la libreria termina subito: nessun listener, nessun observer, nessun frame di animazione.',

  'docs.image.title': 'Integrazione base con immagini HTML',
  'docs.image.text':
    'Metti la classe su un <code>&lt;img&gt;</code>. L’immagine viene ingrandita e spostata con un <code>transform</code> accelerato dalla GPU, quindi le serve un contenitore che la ritagli e le dia una dimensione.',
  'docs.image.cssSnippet': 'styles.css — configurazione consigliata del contenitore',
  'docs.image.whyTitle': 'Perché serve ogni regola',
  'docs.image.whyList': `
            <li><code>overflow: hidden</code> sul contenitore nasconde i bordi ingranditi. Senza, l’immagine scalata deborda sul layout circostante.</li>
            <li>Una dimensione sul contenitore (<code>height</code> o <code>aspect-ratio</code>) mantiene stabile il layout mentre l’immagine si carica.</li>
            <li><code>width/height: 100%</code> e <code>object-fit: cover</code> fanno riempire esattamente la cornice; l’ampiezza del parallax è calcolata dal box dell’immagine stessa.</li>
          `,
  'docs.image.callout':
    '<strong>Il <code>transform</code> dell’immagine appartiene alla libreria.</strong> Non impostare un tuo <code>transform</code>, <code>translate</code>, <code>scale</code> o una <code>transition</code> direttamente sull’<code>&lt;img&gt;</code> — metti questi stili sul contenitore. <code>srcset</code>, <code>sizes</code>, <code>loading="lazy"</code> e <code>decoding="async"</code> vanno benissimo.',

  'docs.background.title': 'Integrazione con immagini di sfondo CSS',
  'docs.background.text':
    'Qualsiasi elemento che non sia un <code>&lt;img&gt;</code> viene trattato come sfondo. Il suo <code>background-image</code> viene mosso su un layer dedicato dietro al contenuto dell’elemento, quindi testi, pulsanti e altri figli non si muovono mai.',
  'docs.background.whatTitle': 'Cosa fa la libreria all’elemento',
  'docs.background.whatList': `
            <li>Inserisce un <code>&lt;div aria-hidden="true" data-deadparallax-layer&gt;</code> come primo figlio. È posizionato in modo assoluto, ritagliato sull’elemento (compreso il <code>border-radius</code>), ignora il puntatore e sta dietro a tutto il contenuto.</li>
            <li>Copia sul layer in movimento i valori calcolati di <code>background-image</code>, <code>background-size</code>, <code>background-position</code> e <code>background-repeat</code>.</li>
            <li>Nasconde l’immagine originale con un <code>background-image: none</code> inline. Il <code>background-color</code> resta e si vede dietro al layer.</li>
            <li>Aggiunge <code>position: relative</code> solo se l’elemento è <code>static</code>, e <code>isolation: isolate</code> così il layer resta sopra lo sfondo dell’elemento ma sotto i suoi figli.</li>
          `,
  'docs.background.overflow': 'L’<code>overflow</code> dell’elemento non viene modificato: i figli possono ancora uscirne.',
  'docs.background.responsiveTitle': 'Sfondi responsive',
  'docs.background.responsiveText':
    'Gli sfondi che cambiano con media query o <code>image-set()</code> continuano a funzionare: dopo un ridimensionamento del viewport, tutti gli elementi con sfondo vengono riletti in un unico passaggio e i layer aggiornati se serve.',
  'docs.background.responsiveSnippet': 'Immagine diversa per gli schermi verticali',
  'docs.background.callout':
    '<strong>Non supportato:</strong> <code>background-attachment: fixed</code> (entra in conflitto con il transform del parallax). Sfondi multipli separati da virgola e gradienti vengono copiati così come sono e si muovono insieme.',

  'docs.orientation.title': 'Orientamento — <code>data-dp-orientation</code>',
  'docs.orientation.text': 'Sceglie l’asse lungo cui si sposta l’immagine.',
  'docs.orientation.meta': `
            <div><dt>Valori</dt><dd>vertical · horizontal</dd></div>
            <div><dt>Predefinito</dt><dd>vertical</dd></div>
            <div class="attr-meta__invalid"><dt>Valore non valido</dt><dd>"diagonal" → vertical</dd><dd class="attr-meta__note">Al suo posto viene usato il valore predefinito, con un avviso in console.</dd></div>
          `,
  'docs.orientation.list': `
            <li><code>vertical</code> — l’immagine si muove sull’asse Y, in senso opposto allo scroll: scorrendo verso il basso sale dentro la cornice.</li>
            <li><code>horizontal</code> — l’immagine si muove sull’asse X, sempre guidata dal normale scroll verticale. La pagina non scorre mai di lato.</li>
          `,
  'docs.orientation.case': 'I valori non distinguono maiuscole e minuscole, e gli spazi attorno vengono ignorati.',

  'docs.scale.title': 'Scala — <code>data-dp-scale</code>',
  'docs.scale.text': 'Ingrandisce l’immagine. La dimensione in più è lo spazio in cui l’immagine può muoversi senza scoprire un bordo.',
  'docs.scale.meta': `
            <div><dt>Valori</dt><dd>numero &gt; 1 (max 3)</dd></div>
            <div><dt>Predefinito</dt><dd>1.4</dd></div>
            <div class="attr-meta__invalid"><dt>Valore non valido</dt><dd>"1.5x" → 1.4 · "5" → 3</dd><dd class="attr-meta__note">Al suo posto viene usato il valore predefinito; sopra 3 il valore viene limitato a 3. In entrambi i casi compare un avviso in console.</dd></div>
          `,
  'docs.scale.travel':
    'L’immagine si sposta di <code>±(scale − 1) × size / 2</code> pixel, dove <em>size</em> è l’altezza (verticale) o la larghezza (orizzontale) dell’immagine. Un’immagine alta 500&nbsp;px con <code>data-dp-scale="1.2"</code> si sposta di 50&nbsp;px in ciascuna direzione mentre attraversa il viewport. I valori sono numeri semplici: <code>"1.5"</code> è valido, <code>"1.5x"</code> e <code>"150%"</code> no.',
  'docs.scale.table': `<thead><tr><th>Valore</th><th>Effetto</th></tr></thead>
              <tbody>
                <tr><td>1.05 – 1.15</td><td>Appena percettibile; adatto a grandi immagini hero e pagine ricche di testo.</td></tr>
                <tr><td>1.2 – 1.35</td><td>Profondità ben visibile. Il punto ideale per la maggior parte dei design.</td></tr>
                <tr><td>1.4 – 2</td><td>Spettacolare; l’immagine viene ritagliata parecchio.</td></tr>
              </tbody>
            `,

  'docs.delay.title': 'Delay — <code>data-dp-delay</code>',
  'docs.delay.text': 'Aggiunge inerzia: invece di seguire esattamente la posizione dello scroll, l’immagine scivola dietro di essa.',
  'docs.delay.meta': `
            <div><dt>Valori</dt><dd>secondi, 0 – 2</dd></div>
            <div><dt>Predefinito</dt><dd>0 (nessuno smoothing)</dd></div>
            <div class="attr-meta__invalid"><dt>Valore non valido</dt><dd>"0.2s" → 0 · "5" → 2</dd><dd class="attr-meta__note">Al suo posto viene usato il valore predefinito; sopra 2 il valore viene limitato a 2. In entrambi i casi compare un avviso in console.</dd></div>
          `,
  'docs.delay.list': `
            <li><code>0</code> disattiva lo smoothing: l’immagine viene posizionata subito a ogni frame.</li>
            <li>Un valore positivo è il tempo che l’immagine impiega ad assestarsi dopo che lo scroll si ferma. <code>0.15</code> risulta reattivo, <code>0.5</code> fluttuante, <code>1</code> pesante.</li>
            <li>Solo numeri semplici: <code>"0.2"</code> è valido, <code>"0.2s"</code> e <code>"200ms"</code> sono considerati non validi.</li>
          `,
  'docs.delay.timing':
    'Il movimento è calcolato dai timestamp, non dal numero di frame, quindi l’immagine si muove in modo identico su schermi a 60, 120 e 144&nbsp;Hz e arriva esattamente a destinazione <em>delay</em> secondi dopo l’ultimo movimento dello scroll.',

  'docs.easing.title': 'Easing — <code>data-dp-easing</code>',
  'docs.easing.text': 'Dà forma all’inerzia quando <code>data-dp-delay</code> è maggiore di 0. Non ha effetto quando il delay è 0.',
  'docs.easing.meta': `
            <div><dt>Valori</dt><dd>linear · ease · ease-in · ease-out · ease-in-out</dd></div>
            <div><dt>Predefinito</dt><dd>ease-out</dd></div>
            <div class="attr-meta__invalid"><dt>Valore non valido</dt><dd>"bounce" → ease-out</dd><dd class="attr-meta__note">Al suo posto viene usato il valore predefinito, con un avviso in console.</dd></div>
          `,
  'docs.easing.curves': 'Le curve sono identiche alle funzioni di temporizzazione CSS con lo stesso nome:',
  'docs.easing.defaultCurve': 'ease-out · predefinito',
  'docs.easing.table': `<thead><tr><th>Valore</th><th>Comportamento</th></tr></thead>
              <tbody>
                <tr><td>linear</td><td>Velocità di recupero costante. Meccanico, molto prevedibile.</td></tr>
                <tr><td>ease</td><td>Partenza rapida, atterraggio lungo e morbido.</td></tr>
                <tr><td>ease-in</td><td>Lento a reagire, poi accelera. Sensazione di peso.</td></tr>
                <tr><td>ease-out</td><td>Reagisce subito, si assesta dolcemente. Il predefinito più naturale.</td></tr>
                <tr><td>ease-in-out</td><td>Morbido a entrambe le estremità. Cinematografico, ideale con delay lunghi.</td></tr>
              </tbody>
            `,
  'docs.easing.sum':
    'Ogni movimento dello scroll avvia un proprio recupero con easing; l’immagine segue la loro somma. Per questo anche <code>ease-in</code> continua a muoversi in modo fluido durante uno scroll continuo, invece di bloccarsi.',

  'docs.multiple.title': 'Più elementi parallax',
  'docs.multiple.text':
    'Aggiungi la classe a quanti elementi vuoi, mescolando immagini e sfondi. Ognuno mantiene le proprie impostazioni; tutti condividono un unico ciclo di animazione, e vengono misurati o aggiornati solo gli elementi vicini al viewport.',
  'docs.multiple.snippet': 'Una galleria con impostazioni diverse',
  'docs.multiple.nested': 'Gli elementi parallax annidati (un’immagine parallax dentro uno sfondo parallax) funzionano, ma visivamente sono raramente una buona idea.',

  'docs.performance.title': 'Considerazioni sulle prestazioni',
  'docs.performance.text': 'Il motore è progettato per fare il meno possibile, il meno spesso possibile:',
  'docs.performance.list': `
            <li><strong>Un solo ciclo condiviso.</strong> Un’unica callback di <code>requestAnimationFrame</code> aggiorna tutti gli elementi. Viene richiesta solo quando qualcosa è cambiato e si ferma appena tutti gli elementi si sono assestati — zero frame a riposo.</li>
            <li><strong>Trigger economici.</strong> Un solo listener <code>scroll</code> passivo in fase di capture (vede anche i contenitori scorrevoli annidati) si limita a programmare un frame.</li>
            <li><strong>Culling per visibilità.</strong> Un <code>IntersectionObserver</code> limita il lavoro agli elementi entro il 25% dal viewport. <code>will-change: transform</code> viene applicato solo a quegli elementi e rimosso quando escono.</li>
            <li><strong>Nessun layout thrashing.</strong> A ogni frame si misurano prima tutti gli elementi visibili, poi si scrivono tutti i transform. Si anima solo <code>transform</code> (<code>translate3d</code> + <code>scale</code>), che il compositor gestisce senza layout né repaint.</li>
            <li><strong>Configurazione in cache.</strong> Gli attributi vengono letti una volta (e di nuovo solo quando cambiano); <code>getComputedStyle</code> si usa all’avvio e dopo i ridimensionamenti del viewport, mai a ogni frame.</li>
            <li><strong>Invalidazione delle dimensioni.</strong> Un <code>ResizeObserver</code> si accorge quando le immagini si caricano o i contenitori cambiano dimensione.</li>
            <li><strong>Schede nascoste.</strong> I browser sospendono i frame di animazione nelle schede in background; grazie ai timestamp il movimento riprende correttamente.</li>
          `,
  'docs.performance.tipsTitle': 'Consigli per chi scrive le pagine',
  'docs.performance.tips': `
            <li>Servi le immagini alla dimensione con cui vengono mostrate (<code>srcset</code>/<code>sizes</code>), più l’extra dovuto a <code>data-dp-scale</code>.</li>
            <li>Preferisci scale moderate: una scala più grande significa una texture più grande da comporre.</li>
            <li>Dai ai contenitori una dimensione fissa o un aspect ratio per evitare spostamenti del layout mentre le immagini si caricano.</li>
          `,

  'docs.compatibility.title': 'Compatibilità browser',
  'docs.compatibility.table': `<thead><tr><th>Browser</th><th>Stato</th></tr></thead>
              <tbody>
                <tr><td>Chrome, Edge (desktop)</td><td>Supportato — test automatici (Chromium).</td></tr>
                <tr><td>Firefox</td><td>Supportato — test automatici.</td></tr>
                <tr><td>Safari (macOS) 14+</td><td>Supportato — test automatici su WebKit, più una checklist manuale.</td></tr>
                <tr><td>Safari su iOS 14+</td><td>Supportato — emulazione automatica di WebKit mobile, più una checklist manuale.</td></tr>
                <tr><td>Chrome su Android</td><td>Supportato — emulazione automatica di Chromium mobile.</td></tr>
                <tr><td>Internet Explorer</td><td>Non supportato.</td></tr>
              </tbody>
            `,
  'docs.compatibility.text':
    'La libreria si basa su <code>IntersectionObserver</code>, <code>ResizeObserver</code>, <code>MutationObserver</code>, <code>requestAnimationFrame</code> e <code>matchMedia</code>. Se manca uno dei primi due non fa nulla e la pagina resta statica — non rompe mai la pagina.',
  'docs.compatibility.callout':
    '<strong>A proposito di Safari.</strong> I test automatici girano sulla build WebKit di Playwright, che è vicina — ma non identica — a ogni versione di Safari distribuita. Lo scroll inerziale e la barra degli indirizzi che si comprime su iOS vengono verificati a mano su dispositivi reali.',

  'docs.accessibility.title': 'Accessibilità e movimento ridotto',
  'docs.accessibility.list': `
            <li>Quando il sistema operativo chiede movimento ridotto (<code>prefers-reduced-motion: reduce</code>), DeadParallax non applica <strong>alcun transform</strong>: le immagini appaiono alla loro dimensione naturale e gli sfondi restano fermi. L’impostazione viene seguita dal vivo, senza ricaricare.</li>
            <li>Il layer di sfondo inserito è <code>aria-hidden</code> e ignora il puntatore; non riceve mai il focus e non copre mai il contenuto.</li>
            <li>Il contenuto non viene mai spostato — solo le immagini. L’ordine di lettura e di focus non cambia.</li>
            <li>Dai alle immagini significative un vero testo <code>alt</code>, e a quelle decorative <code>alt=""</code>, esattamente come senza la libreria.</li>
            <li>Scale grandi con delay lunghi possono risultare fastidiose per chi soffre di disturbi vestibolari anche senza l’impostazione di sistema; mantieni gli effetti moderati.</li>
          `,
  'docs.accessibility.snippet': 'Facoltativo: rispetta l’impostazione anche nel tuo CSS',

  'docs.troubleshooting.title': 'Risoluzione dei problemi',
  'docs.troubleshooting.spillTitle': 'L’immagine ingrandita deborda sul layout',
  'docs.troubleshooting.spillText': 'Il contenitore ha bisogno di <code>overflow: hidden</code>. Vedi <a href="#image">integrazione con immagini</a>.',
  'docs.troubleshooting.nothingTitle': 'Non si muove nulla',
  'docs.troubleshooting.nothingList': `
            <li>Verifica che la classe sia esattamente <code>deadparallax</code> e che l’URL dello script si carichi (pannello Rete).</li>
            <li>Controlla l’impostazione di movimento ridotto del sistema operativo — quando è attiva la libreria resta ferma di proposito.</li>
            <li>Gli elementi aggiunti alla pagina dopo il caricamento non vengono animati. Inseriscili nell’HTML iniziale.</li>
            <li>Un elemento la cui immagine riempie esattamente il box ma ha <code>data-dp-scale</code> vicino a 1 non ha quasi spazio per muoversi.</li>
          `,
  'docs.troubleshooting.invalidTitle': 'Un attributo sembra non avere effetto',
  'docs.troubleshooting.invalidText': `
            Apri la console del browser. Un valore non valido o fuori intervallo viene sostituito dal default (o limitato al massimo) e segnalato una volta per elemento e
            valore, insieme ai valori ammessi e al valore usato al suo posto:
          `,
  'docs.troubleshooting.jitterTitle': 'L’immagine salta o trema',
  'docs.troubleshooting.jitterText':
    'Rimuovi qualsiasi <code>transform</code>, <code>translate</code>, <code>scale</code> o <code>transition</code> impostato direttamente sull’<code>&lt;img&gt;</code>; la libreria scrive il transform a ogni frame.',
  'docs.troubleshooting.backgroundTitle': 'Un elemento con sfondo appare diverso',
  'docs.troubleshooting.backgroundList': `
            <li><code>background-attachment: fixed</code> non è supportato.</li>
            <li>Il layer copre il padding box dell’elemento. Con <code>background-origin: border-box</code> e bordi trasparenti, l’immagine non si vede più sotto il bordo.</li>
            <li>Se il tuo CSS usa <code>:first-child</code> dentro l’elemento, ricorda che la libreria inserisce il proprio layer come primo figlio.</li>
          `,
  'docs.troubleshooting.dropdownTitle': 'Un menu a tendina dentro un elemento con sfondo finisce dietro le sezioni successive',
  'docs.troubleshooting.dropdownText':
    'Gli elementi con sfondo ricevono <code>isolation: isolate</code>, che confina lo <code>z-index</code> dei figli dentro l’elemento. Dai all’elemento stesso uno <code>z-index</code> (con <code>position</code>) per portarlo sopra gli elementi vicini.',
  'docs.troubleshooting.twiceTitle': 'Lo script viene eseguito due volte',
  'docs.troubleshooting.twiceText': 'Includi il file una sola volta per pagina. Due copie creerebbero ciascuna un proprio layer per gli elementi con sfondo.',
};

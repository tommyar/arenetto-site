// Selected push/pull pairs from the 31-button G–C–F map, low to high.
// Row 1 buttons 2–4, row 2 buttons 13–16, row 3 buttons 24–26.
export const keyboard = [
  [['Q',55,57], ['W',59,60], ['E',62,64]],
  [['A',60,62], ['S',64,65], ['D',67,69], ['F',72,71]],
  [['Z',65,67], ['X',69,70], ['C',72,74]],
];

export const online = {
  en: {
    path: '/online-accordion/', link: 'Play online',
    title: 'Play Accordion Online Free | Virtual Button Accordion | Arenetto',
    description: 'Play a virtual accordion with your keyboard, mouse or touchscreen. Try ten diatonic buttons, switch bellows direction and learn a short phrase without a download.',
    heading: 'Online accordion', tuning: 'G–C–F', direction: 'Bellows', push: 'Push', pull: 'Pull',
    intro: 'Tap or hold a pearl to play. On a computer, press the letters printed below the notes. Try several at once for a chord.',
    exercise: 'Your first phrase',
    first: 'Choose Push. Play A, S, D, then F in the middle row. Listen for C, E, G and the higher C.',
    second: 'Switch to Pull and play A, S, D again. The same buttons now give you D, F and A. Finish by switching back to Push and holding A.',
    learn: 'Try a G–C–F exercise in the app',
    scope: 'This free browser demo uses ten buttons and synthesized sound. For recorded accordion sounds and guided song practice, get Arenetto on iPhone, iPad or Android.',
    unavailable: 'Playing needs JavaScript and a browser with Web Audio. You can still read the exercise below.',
    keys: 'Letter shortcuts', stop: 'Stop sound', guide: 'Practice songs in the app',
  },
  es: {
    path: '/es/acordeon-virtual/', link: 'Toca en línea',
    title: 'Acordeón virtual gratis | Toca en línea con Arenetto',
    description: 'Toca el acordeón de botones en línea con el teclado, el mouse o la pantalla táctil. Prueba el fuelle y aprende una frase en Sol–Do–Fa sin descargar nada.',
    heading: 'Acordeón virtual', tuning: 'Sol–Do–Fa', direction: 'Fuelle', push: 'Cerrar', pull: 'Abrir',
    intro: 'Toca un botón o mantenlo presionado. En la computadora, usa las letras que aparecen debajo de las notas. Pulsa varias a la vez para formar un acorde.',
    exercise: 'Tu primera frase',
    first: 'Elige Cerrar. Toca las letras A, S, D y F de la hilera de en medio. Escucha el Do, el Mi, el Sol y el Do agudo.',
    second: 'Elige Abrir y repite A, S y D. Ahora suenan Re, Fa y La. Para terminar, vuelve a Cerrar y mantén presionada la A.',
    learn: 'Prueba un ejercicio en Sol–Do–Fa en la app',
    scope: 'Esta versión en línea tiene diez botones y sonido sintetizado. Para tocar con sonidos grabados de acordeón y practicar canciones con guías, descarga Arenetto en iPhone, iPad o Android.',
    unavailable: 'Para tocar necesitas JavaScript y un navegador con Web Audio. Puedes leer el ejercicio a continuación.',
    keys: 'Atajos de letras', stop: 'Detener sonido', guide: 'Practica canciones en la app',
  },
};

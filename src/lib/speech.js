// Écoute une phrase et renvoie son texte. Rejette avec un message à afficher.
export function listen() {
  return new Promise((resolve, reject) => {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) { reject(new Error("La dictée n'existe pas ici. Utilisez le micro du clavier.")); return; }
    const r = new Recognition();
    let text = "";
    let failure = "Je n'ai rien entendu. Réessayez.";
    r.lang = "fr-CH";
    r.onresult = e => { text = e.results[0][0].transcript; };
    r.onerror = e => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") failure = "Le micro est bloqué. Autorisez-le, ou utilisez le micro du clavier.";
    };
    r.onend = () => (text.trim() ? resolve(text) : reject(new Error(failure)));
    try { r.start(); } catch (e) { reject(new Error("La dictée ne démarre pas. Utilisez le micro du clavier.")); }
  });
}

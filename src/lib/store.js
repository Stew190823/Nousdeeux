import { useEffect, useState } from "react";
import { collection, deleteDoc, doc, onSnapshot, setDoc, updateDoc } from "firebase/firestore";
import { db } from "./firebase";

export const PEOPLE = {
  moi: "Stew",
  epouse: "Laurettina",
  nous: "Nous deux",
};

const COLLECTIONS = ["events", "messages", "items", "freezers", "freezerItems"];

// Toutes les données partagées, mises à jour en direct. null = pas encore chargé.
export function useShared(active) {
  const [data, setData] = useState(Object.fromEntries(COLLECTIONS.map(n => [n, null])));
  const [error, setError] = useState(null);
  useEffect(() => {
    if (!active) return undefined;
    const stops = COLLECTIONS.map(name => onSnapshot(
      collection(db, name),
      snap => setData(d => ({ ...d, [name]: snap.docs.map(x => ({ ...x.data(), id: x.id })) })),
      e => setError(e.code || "inconnue"),
    ));
    return () => stops.forEach(stop => stop());
  }, [active]);
  return { data, error };
}

// Écritures : l'écran réagit tout de suite, l'envoi part dès qu'il y a du réseau.
export function makeActions(onError) {
  const run = promise => { promise.catch(onError); };
  return {
    add(name, values) {
      const ref = doc(collection(db, name));
      run(setDoc(ref, values));
    },
    update(name, id, values) { run(updateDoc(doc(db, name, id), values)); },
    remove(name, id) { run(deleteDoc(doc(db, name, id))); },
    restore(name, { id, ...values }) { run(setDoc(doc(db, name, id), values)); },
  };
}

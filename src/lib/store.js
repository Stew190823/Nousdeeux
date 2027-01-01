import { useEffect, useState } from "react";
import { collection, deleteDoc, doc, onSnapshot, setDoc, updateDoc } from "firebase/firestore";
import { db } from "./firebase";

export const PEOPLE = {
  moi: "Stew",
  epouse: "Laurettina",
  nous: "Nous deux",
};

const COLLECTIONS = ["events", "messages", "items", "freezers", "freezerItems", "laundry", "laundryModels", "groceries"];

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
// Chaque écriture est aussi notée dans « log », pour prévenir l'autre.
export function makeActions(onError, read, log) {
  const run = promise => { promise.catch(onError); };
  const current = (name, id) => log.latest(name, id, (read()[name] || []).find(x => x.id === id));
  return {
    add(name, values) {
      const ref = doc(collection(db, name));
      log.record(name, ref.id, undefined, values);
      run(setDoc(ref, values));
      return ref.id;
    },
    update(name, id, values) {
      const before = current(name, id);
      if (before) log.record(name, id, before, { ...before, ...values });
      run(updateDoc(doc(db, name, id), values));
    },
    remove(name, id) {
      log.record(name, id, current(name, id), undefined);
      run(deleteDoc(doc(db, name, id)));
    },
    restore(name, { id, ...values }) {
      log.record(name, id, current(name, id), values);
      run(setDoc(doc(db, name, id), values));
    },
  };
}

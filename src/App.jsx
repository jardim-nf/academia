/*
App React (single-file) - Free Exercise DB
- Busca os exercícios combinados em: https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json
- UI em Português (estilo inspirado no DeuFome). Usa Tailwind CSS classes — assumir que Tailwind está configurado no projeto.
- Funcionalidades incluídas:
  * Busca por nome
  * Filtros: músculo primário, equipamento, nível
  * Exibição de imagens e instruções
  * Favoritos (localStorage)
  * "Meu Treino" (montar lista, exportar JSON)
  * Tradução básica das instruções (dicionário simples para termos comuns)

Como usar:
- Coloque este arquivo como `App.jsx` em um projeto Vite + React + Tailwind.
- Rode `npm install` e `npm run dev`.

OBS: imagens apontam para: https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/<IMAGE_PATH>
*/

import React, { useEffect, useMemo, useState } from "react";

export default function App() {
  const RAW_JSON =
    "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json";

  const [exercises, setExercises] = useState([]);
  const [q, setQ] = useState("");
  const [filterMuscle, setFilterMuscle] = useState("");
  const [filterEquip, setFilterEquip] = useState("");
  const [filterLevel, setFilterLevel] = useState("");
  const [favorites, setFavorites] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("fe_favs") || "[]");
    } catch (e) {
      return [];
    }
  });
  const [workout, setWorkout] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("fe_workout") || "[]");
    } catch (e) {
      return [];
    }
  });
  const [translateOn, setTranslateOn] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    setLoading(true);
    fetch(RAW_JSON)
      .then((r) => r.json())
      .then((data) => {
        setExercises(data);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    localStorage.setItem("fe_favs", JSON.stringify(favorites));
  }, [favorites]);

  useEffect(() => {
    localStorage.setItem("fe_workout", JSON.stringify(workout));
  }, [workout]);

  // Tradução simples (apenas palavras comuns) - melhora manualmente se desejar.
  const smallDict = useMemo(
    () => ({
      sit: "sentar",
      stand: "ficar em pé",
      lie: "deitar",
      "on the floor": "no chão",
      "on your back": "deitado de costas",
      "on your stomach": "deitado de bruços",
      raise: "levante",
      lower: "abaixe",
      repeat: "repita",
      "the starting position": "posição inicial",
      breathe: "respire",
      slowly: "lentamente",
      "arms": "braços",
      "legs": "pernas",
      "knee": "joelho",
      "knees": "joelhos",
      "hip": "quadril",
      "shoulder": "ombro",
      "shoulders": "ombros",
      "back": "costas",
      "hold": "segure",
      "pause": "pausa",
      "at the top": "no topo",
      "at the bottom": "na parte inferior",
      "push": "empurre",
      "pull": "puxe",
      "palms": "palmas",
      "facing": "virado",
      "to the side": "para o lado",
      "to the front": "para frente",
      "keep": "mantenha",
    }),
    []
  );

  function translateText(text) {
    // text may be array or string
    if (!text) return text;
    if (Array.isArray(text)) text = text.join(" \n\n");
    let t = text;
    // lowercase copy for matching, but replace on original to keep punctuation
    Object.keys(smallDict).forEach((eng) => {
      const re = new RegExp(eng, "gi");
      t = t.replace(re, (m) => {
        // maintain capitalization if present
        const translated = smallDict[eng];
        if (m[0] === m[0].toUpperCase())
          return translated.charAt(0).toUpperCase() + translated.slice(1);
        return translated;
      });
    });
    return t;
  }

  // Helper for image url
  function imgUrl(path) {
    if (!path) return null;
    return `https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/${path}`;
  }

  const muscles = useMemo(() => {
    const s = new Set();
    exercises.forEach((ex) => {
      (ex.primaryMuscles || []).forEach((m) => s.add(m));
    });
    return Array.from(s).sort();
  }, [exercises]);

  const equipments = useMemo(() => {
    const s = new Set();
    exercises.forEach((ex) => {
      if (ex.equipment) s.add(ex.equipment);
    });
    return Array.from(s).sort();
  }, [exercises]);

  const levels = useMemo(() => {
    const s = new Set();
    exercises.forEach((ex) => {
      if (ex.level) s.add(ex.level);
    });
    return Array.from(s).sort();
  }, [exercises]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return exercises
      .filter((ex) => {
        if (filterMuscle && !(ex.primaryMuscles || []).includes(filterMuscle)) return false;
        if (filterEquip && ex.equipment !== filterEquip) return false;
        if (filterLevel && ex.level !== filterLevel) return false;
        if (!term) return true;
        const inName = (ex.name || "").toLowerCase().includes(term);
        const inPrimary = (ex.primaryMuscles || []).join(" ").toLowerCase().includes(term);
        const inInstructions = (ex.instructions || []).join(" ").toLowerCase().includes(term);
        return inName || inPrimary || inInstructions;
      })
      .slice(0, 500); // limit to 500 for performance
  }, [exercises, q, filterMuscle, filterEquip, filterLevel]);

  function toggleFav(id) {
    setFavorites((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      return [...prev, id];
    });
  }

  function addToWorkout(ex) {
    setWorkout((prev) => {
      if (prev.find((p) => p.id === ex.id)) return prev;
      return [...prev, { id: ex.id, name: ex.name }];
    });
  }

  function removeFromWorkout(id) {
    setWorkout((prev) => prev.filter((p) => p.id !== id));
  }

  function clearWorkout() {
    setWorkout([]);
  }

  function downloadWorkout() {
    const blob = new Blob([JSON.stringify(workout, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "meu_treino.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white text-gray-900">
      <header className="bg-black text-white p-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-yellow-400 flex items-center justify-center font-bold text-black">DF</div>
          <div>
            <h1 className="text-xl font-extrabold">DeuTreino — Exercícios</h1>
            <p className="text-xs opacity-80">Base: Free Exercise DB — traduzido para PT-BR</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            className="px-3 py-1 bg-yellow-400 text-black rounded-md font-semibold"
            onClick={() => {
              setTranslateOn((s) => !s);
            }}
            title="Traduzir instruções (tradução simples)">
            {translateOn ? "Inglês" : "Traduzir"}
          </button>
          <button
            className="px-3 py-1 bg-transparent border border-white rounded-md"
            onClick={() => {
              // abrir favoritos em modal simples
              const favList = favorites.map((id) => exercises.find((e) => e.id === id)).filter(Boolean);
              if (favList.length === 0) return alert("Nenhum favorito ainda.");
              const names = favList.map((f) => `- ${f.name}`).join("\n");
              alert(`Favoritos:\n${names}`);
            }}>
            Favoritos ({favorites.length})
          </button>
        </div>
      </header>

      <main className="p-6 max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-6">
        {/* Sidebar */}
        <aside className="md:col-span-1 bg-white rounded-2xl p-4 shadow-sm">
          <div className="mb-4">
            <label className="block text-sm font-semibold mb-1">Pesquisar</label>
            <input
              className="w-full border rounded-lg px-3 py-2"
              placeholder="Nome, músculo, instrução..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>

          <div className="mb-3">
            <label className="block text-sm font-semibold mb-1">Músculo primário</label>
            <select
              className="w-full border rounded-lg px-3 py-2"
              value={filterMuscle}
              onChange={(e) => setFilterMuscle(e.target.value)}>
              <option value="">— Todos —</option>
              {muscles.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div className="mb-3">
            <label className="block text-sm font-semibold mb-1">Equipamento</label>
            <select
              className="w-full border rounded-lg px-3 py-2"
              value={filterEquip}
              onChange={(e) => setFilterEquip(e.target.value)}>
              <option value="">— Todos —</option>
              {equipments.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div className="mb-3">
            <label className="block text-sm font-semibold mb-1">Nível</label>
            <select
              className="w-full border rounded-lg px-3 py-2"
              value={filterLevel}
              onChange={(e) => setFilterLevel(e.target.value)}>
              <option value="">— Todos —</option>
              {levels.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-4">
            <h3 className="font-semibold mb-2">Meu Treino ({workout.length})</h3>
            <div className="space-y-2 max-h-48 overflow-auto">
              {workout.length === 0 && <div className="text-sm text-gray-500">Nenhum exercício adicionado.</div>}
              {workout.map((w) => (
                <div key={w.id} className="flex items-center justify-between bg-gray-50 px-3 py-2 rounded">
                  <div className="text-sm">{w.name}</div>
                  <div className="flex items-center gap-2">
                    <button className="text-xs underline" onClick={() => removeFromWorkout(w.id)}>
                      remover
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex gap-2 mt-3">
              <button className="flex-1 py-2 rounded bg-black text-white font-semibold" onClick={downloadWorkout}>
                Exportar JSON
              </button>
              <button className="py-2 px-3 rounded bg-gray-200" onClick={clearWorkout}>
                Limpar
              </button>
            </div>
          </div>
        </aside>

        {/* Grid */}
        <section className="md:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-bold">Exercícios ({filtered.length})</h2>
            <div className="text-sm text-gray-500">Carregando: {loading ? "Sim" : "Não"}</div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((ex) => (
              <article
                key={ex.id}
                className="bg-white rounded-2xl shadow p-4 hover:shadow-md transition cursor-pointer"
                onClick={() => setSelected(ex)}>
                <div className="h-40 rounded-lg bg-gray-100 overflow-hidden mb-3 flex items-center justify-center">
                  {ex.images && ex.images[0] ? (
                    // use first image
                    // imgUrl expects path like 'Air_Bike/0.jpg'
                    <img
                      src={imgUrl(ex.images[0])}
                      alt={ex.name}
                      className="object-cover w-full h-full"
                    />
                  ) : (
                    <div className="text-sm text-gray-400">Sem imagem</div>
                  )}
                </div>
                <h3 className="font-bold text-lg">{ex.name}</h3>
                <div className="text-sm text-gray-600 mt-1">Músculos: {(ex.primaryMuscles || []).join(", ")}</div>

                <div className="mt-3 flex items-center justify-between">
                  <div className="flex gap-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleFav(ex.id);
                      }}
                      className={`px-3 py-1 rounded ${favorites.includes(ex.id) ? "bg-yellow-400 font-semibold" : "bg-gray-100"}`}>
                      {favorites.includes(ex.id) ? "Favorito" : "Curtir"}
                    </button>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        addToWorkout(ex);
                      }}
                      className="px-3 py-1 rounded bg-black text-white font-semibold">
                      + Meu Treino
                    </button>
                  </div>
                  <div className="text-xs text-gray-500">{ex.level || "-"}</div>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>

      {/* Modal / Drawer for selected */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white max-w-3xl w-full rounded-2xl shadow p-6 relative">
            <button
              className="absolute right-4 top-4 text-gray-600"
              onClick={() => setSelected(null)}>
              Fechar
            </button>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <div className="h-64 rounded-lg overflow-hidden bg-gray-100">
                  {selected.images && selected.images[0] ? (
                    <img src={imgUrl(selected.images[0])} alt={selected.name} className="object-cover w-full h-full" />
                  ) : (
                    <div className="text-sm text-gray-400 p-6">Sem imagem</div>
                  )}
                </div>

                <div className="mt-3 flex gap-2">
                  <button
                    className="flex-1 py-2 rounded bg-black text-white font-semibold"
                    onClick={() => addToWorkout(selected)}>
                    Adicionar ao treino
                  </button>
                  <button className="py-2 px-3 rounded bg-gray-200" onClick={() => toggleFav(selected.id)}>
                    {favorites.includes(selected.id) ? "Remover favorito" : "Favoritar"}
                  </button>
                </div>
              </div>

              <div className="md:col-span-2">
                <h3 className="text-2xl font-bold">{selected.name}</h3>
                <div className="text-sm text-gray-600 mt-1">Músculos primários: {(selected.primaryMuscles || []).join(", ")}</div>
                <div className="text-sm text-gray-600">Equipamento: {selected.equipment || "-"} • Nível: {selected.level || "-"}</div>

                <div className="mt-4">
                  <h4 className="font-semibold mb-2">Instruções</h4>
                  <div className="prose max-w-none text-sm">
                    {translateOn ? (
                      <pre className="whitespace-pre-wrap">{translateText(selected.instructions)}</pre>
                    ) : (
                      <ol className="list-decimal ml-5">
                        {(selected.instructions || []).map((i, idx) => (
                          <li key={idx} className="mb-2">
                            {i}
                          </li>
                        ))}
                      </ol>
                    )}
                  </div>

                  <div className="mt-4">
                    <h5 className="font-semibold mb-2">Mais</h5>
                    <div className="text-sm text-gray-700 space-y-1">
                      <div>Força: {selected.force || "-"}</div>
                      <div>Mecânica: {selected.mechanic || "-"}</div>
                      <div>Categoria: {selected.category || "-"}</div>
                      <div>Secundários: {(selected.secondaryMuscles || []).join(", ") || "-"}</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <footer className="p-6 text-center text-xs text-gray-500">
        Base de dados: Free Exercise DB — <a className="underline" href="https://github.com/yuhonas/free-exercise-db" target="_blank" rel="noreferrer">repositório original</a> • Imagens hospedadas no GitHub.
      </footer>
    </div>
  );
}

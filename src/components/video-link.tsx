const URL_RE = /https?:\/\/\S+/;

/** Las notas de un ejercicio pueden llevar un enlace al vídeo; se enseña aparte. */
export function splitNotes(notes: string) {
  return { note: notes.replace(URL_RE, "").trim(), video: notes.match(URL_RE)?.[0] ?? null };
}

export function VideoLink({ url }: { url: string }) {
  return (
    <a href={url} target="_blank" rel="noreferrer" className="inline-block py-2 text-sm font-medium text-lime-accent hover:underline">
      Ver vídeo
    </a>
  );
}

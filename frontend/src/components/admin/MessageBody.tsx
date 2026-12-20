/**
 * Ziyaretçinin yazdığı mesajı DÜZ METİN olarak gösterir. HTML olarak yorumlanmaz:
 * React metin düğümlerini kaçışlar, burada bilerek dangerouslySetInnerHTML kullanılmaz.
 */
export function MessageBody({ text }: { text: string }) {
  return <p className="whitespace-pre-wrap break-words leading-7">{text}</p>;
}

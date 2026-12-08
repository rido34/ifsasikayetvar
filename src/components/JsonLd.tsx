/** Yapılandırılmış veri (schema.org JSON-LD). `<` karakteri kaçırılır, böylece içerik </script> kapatamaz. */
export default function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

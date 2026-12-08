// Kişisel veri tespiti ve maskeleme (telefon, TC kimlik no, IBAN, e-posta, kart no)
type Rule = { name: string; re: RegExp; mask: (m: string) => string };

const RULES: Rule[] = [
  {
    name: "IBAN",
    re: /\bTR\s?\d{2}(?:\s?\d{4}){5}\s?\d{2}\b/gi,
    mask: () => "TR** **** **** **** **** **** **",
  },
  {
    name: "Kart numarası",
    re: /\b(?:\d{4}[\s-]?){3}\d{4}\b/g,
    mask: (m) => "**** **** **** " + m.replace(/\D/g, "").slice(-4),
  },
  {
    name: "Telefon numarası",
    re: /(?:\+90[\s-]?|0)?\(?5\d{2}\)?[\s-]?\d{3}[\s-]?\d{2}[\s-]?\d{2}\b/g,
    mask: (m) => "05** *** ** " + m.replace(/\D/g, "").slice(-2),
  },
  {
    name: "TC kimlik numarası",
    re: /\b[1-9]\d{10}\b/g,
    mask: () => "***********",
  },
  {
    name: "E-posta adresi",
    re: /\b[\w.+-]+@[\w-]+\.[\w.-]+\b/g,
    mask: (m) => m[0] + "***@***",
  },
];

export function detectPII(text: string): string[] {
  // Kurallar sırayla uygulanır; böylece IBAN içindeki rakamlar ayrıca "kart numarası" sayılmaz.
  const found: string[] = [];
  let rest = text;
  for (const r of RULES) {
    const next = rest.replace(r.re, (m) => r.mask(m));
    if (next !== rest) found.push(r.name);
    rest = next;
  }
  return found;
}

export function maskPII(text: string): { text: string; masked: boolean } {
  let out = text;
  for (const r of RULES) out = out.replace(r.re, (m) => r.mask(m));
  return { text: out, masked: out !== text };
}

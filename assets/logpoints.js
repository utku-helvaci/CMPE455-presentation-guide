/* The texts to paste as Chrome logpoints. The guide page shows them, and the rehearsal that
   produced the screenshots pasted these same texts. They read variables of the paused line and
   print them; they change nothing in the program. */
(() => {
  const COLOR = { STUDENT: "#1c5d99", EVALUATOR: "#7a3e9d" };
  // label: who, which step, what time
  const head = (who, step) => [
    `%c ${who} %c ${step} %c \${new Date().toLocaleTimeString("en-GB")}%c`,
    `"background:${COLOR[who]};color:#fff;font-weight:700","background:#ffd95a;color:#111;font-weight:700","color:#666","font-weight:400"`,
  ];
  const ends = (x) => `\${${x}.toHex().replace(/^(.{32}).+(.{16})$/,"$1 … $2")}`;
  const text = (x) => `\${new TextDecoder().decode(${x}.slice(0,70),{stream:true}).replace(/\\s+/g," ")+(${x}.length>70?" …":"")}`;
  const line = (who, step, body, styles = "") => {
    const [format, css] = head(who, step);
    return "`" + format + body + "`," + css + styles;
  };
  const BIG = `,"font-weight:700;font-size:15px","font-weight:400"`;
  const big = (x) => `%c${x}%c`;
  const hash = (who, x) => `,(crypto.subtle.digest("SHA-256",${x}).then(h=>console.log("%c ${who} %c SHA-256 HASH of the "+item+" %c "+new Date().toLocaleTimeString("en-GB")+"%c\\n   "+new Uint8Array(h).toHex(),"background:${COLOR[who]};color:#fff;font-weight:700","background:#ffd95a;color:#111;font-weight:700","color:#666","")),"")`;

  globalThis.STMA_LOGPOINTS = (who) => [
    { id: "K", file: "workspace.js", line: 1108, when: "you click Generate keys", shows: "RSA key pairs",
      text: line(who, "NEW RSA KEY PAIRS", ["signing", "encryption"].map((p) =>
        `\\n${p === "signing" ? "S  signing key   " : "E  encryption key"}\\n   public  n = \${keys.${p}PublicPem.replace(/-----[^-]+-----|\\s/g,"").slice(44,84)}…\\n   private d = …\${keys.${p}PrivatePem.replace(/-----[^-]+-----|\\s/g,"").slice(580,620)}…`).join("")) },
    { id: "S1", file: "document-crypto.js", line: 286, when: "you send", shows: "plain text, hash, signature",
      text: line(who, "SEND 1 · SIGN", `\\n\${item} before encryption (\${data.length} bytes)\\n   ${text("data")}\\nsignature, RSA-PSS (\${signature.length} bytes)\\n   ${ends("signature")}`) + hash(who, "data") },
    { id: "S2", file: "document-crypto.js", line: 312, when: "you send", shows: "DES key, IV, encrypted data",
      text: line(who, "SEND 2 · DES-CBC", `\\nnew DES key  ${big("${desKey.toHex()}")}\\nIV           \${iv.toHex()}\\nencrypted \${item} (\${ciphertext.length} bytes)\\n   ${ends("ciphertext")}`, BIG) },
    { id: "S3", file: "document-crypto.js", line: 324, when: "you send", shows: "DES key locked with RSA",
      text: line(who, "SEND 3 · RSA LOCKS THE DES KEY", `\\nDES key encrypted for the receiver, RSA-OAEP (384 bytes)\\n   \${Uint8Array.fromBase64(sealed.wrapped_des_key_b64).toHex().replace(/^(.{32}).+(.{16})$/,"$1 … $2")}`) },
    { id: "R1", file: "document-crypto.js", line: 351, when: "you receive", shows: "locked key, recovered DES key",
      text: line(who, "RECEIVE 1 · RSA UNLOCKS THE DES KEY", `\\nlocked DES key received\\n   ${ends("wrappedKey")}\\nrecovered DES key  ${big("${desKey.toHex()}")}`, BIG) },
    { id: "R2", file: "document-crypto.js", line: 367, when: "you receive", shows: "encrypted and decrypted data",
      text: line(who, "RECEIVE 2 · DES-CBC", `\\nencrypted \${item} received (\${ciphertext.length} bytes), IV \${iv.toHex()}\\n   ${ends("ciphertext")}\\ndecrypted \${item} (\${data.length} bytes)\\n   ${text("data")}`) + hash(who, "data") },
    { id: "R3", file: "document-crypto.js", line: 373, when: "you receive", shows: "verification key and result",
      text: line(who, "RECEIVE 3 · VERIFY", `\\nsignature\\n   ${ends("signature")}\\nchecked with the sender's public key\\n   n = \${signerPublicPem.replace(/-----[^-]+-----|\\s/g,"").slice(44,84)}…\\nresult  ${big('${verified?"VALID":"INVALID"}')}`, `,\`color:\${verified?"#0f9d58":"#e5383b"};font-weight:700;font-size:15px\`,""`) },
  ];
})();

/**
 * Honeypot anti-bot: kolom "website" yang disembunyikan dari pengunjung (di luar layar,
 * tidak bisa di-tab, diabaikan pembaca layar). Manusia tidak akan mengisinya; bot pengisi
 * form biasanya mengisi semua kolom → backend mengabaikan kiriman tersebut.
 * Sengaja TIDAK memakai display:none karena sebagian bot melewati kolom yang tersembunyi begitu.
 */
export default function Honeypot({ value, onChange }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute -left-[10000px] h-px w-px overflow-hidden opacity-0">
      <label htmlFor="hp-website">Website</label>
      <input id="hp-website" name="website" type="text" tabIndex={-1} autoComplete="off" value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

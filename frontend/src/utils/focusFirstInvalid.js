/**
 * Setelah form gagal dikirim: gulir ke kolom pertama yang salah lalu fokuskan.
 * Penting di HP (kolom bisa tertutup bar bawah / di luar layar) dan untuk pengguna keyboard &
 * pembaca layar. Kolom ditandai aria-invalid oleh komponen <Field>. Dicari di pop up yang
 * sedang terbuka lebih dulu, lalu di seluruh halaman.
 */
export function focusFirstInvalid() {
  // tunggu React selesai menggambar pesan error
  requestAnimationFrame(() => {
    const dialogs = document.querySelectorAll('[role="dialog"]');
    const scope = dialogs[dialogs.length - 1] || document;
    const el = scope.querySelector('[aria-invalid="true"]');
    if (!el) return;
    el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    // grup pilihan (mis. bintang rating): fokuskan pilihan pertamanya
    const target = el.getAttribute('role') === 'radiogroup' ? el.querySelector('[role="radio"]') : el;
    target?.focus({ preventScroll: true });
  });
}

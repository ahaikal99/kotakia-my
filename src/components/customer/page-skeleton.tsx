// Rangka halaman akaun semasa data dimuatkan.
// Digunakan oleh loading.tsx setiap halaman supaya navigasi antara halaman akaun terus berlaku
// (layout akaun kekal, hanya kandungan halaman menunggu data).
const block = "animate-pulse rounded-2xl bg-white";

export function PageSkeleton({ variant = "list" }: { variant?: "list" | "detail" | "form" }) {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Memuatkan">
      <div className="space-y-2">
        <div className="h-4 w-24 animate-pulse rounded bg-white" />
        <div className="h-10 w-64 max-w-full animate-pulse rounded-xl bg-white" />
      </div>
      {variant === "detail" && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className={`h-28 ${block}`} />
          ))}
        </div>
      )}
      {variant === "form" ? (
        <>
          <div className={`h-80 ${block}`} />
          <div className={`h-56 ${block}`} />
        </>
      ) : (
        <div className={`h-72 ${block}`} />
      )}
    </div>
  );
}

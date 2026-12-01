export function ManMattersPage() {
  return (
    <section
      aria-label="Man Matters curated canvas"
      className="min-h-[72vh] rounded-[28px] border-[1.5px] border-white/15 p-8 flex flex-col justify-between text-[#edf5ef]"
      style={{
        background: 'radial-gradient(circle at 20% 20%, #1c3554 0%, #091c12 75%)'
      }}
    >
      <div className="space-y-2">
        <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-white/10 border border-white/20">
          Man Matters
        </span>
        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight m-0">Man Matters</h1>
      </div>
      <p className="text-sm text-[#b9d1c3] m-0">Curated brand canvas.</p>
    </section>
  );
}

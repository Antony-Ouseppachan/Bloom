export function LittleJoysPage() {
  return (
    <section
      aria-label="Little Joys curated canvas"
      className="min-h-[72vh] rounded-[28px] border-[1.5px] border-[#18221c]/15 p-8 flex flex-col justify-between text-[#18221c]"
      style={{
        background: 'radial-gradient(circle at 20% 20%, #ffe082 0%, #fff8e1 75%)'
      }}
    >
      <div className="space-y-2">
        <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-[#18221c]/10 border border-[#18221c]/20">
          Little Joys
        </span>
        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight m-0">Little Joys</h1>
      </div>
      <p className="text-sm text-[#3d4a43] m-0">Curated brand canvas.</p>
    </section>
  );
}

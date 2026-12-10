export default function TypingIndicator() {
  return (
    <div className="flex items-end gap-3 text-steel" role="status">
      <span aria-hidden="true" className="flex h-5 items-end gap-[3px]">
        <span className="lift-bar h-5 w-1.5 rounded-sm bg-plate-red" />
        <span className="lift-bar h-5 w-1.5 rounded-sm bg-plate-blue" />
        <span className="lift-bar h-5 w-1.5 rounded-sm bg-plate-yellow" />
      </span>
      <span className="text-sm">Coach is writing…</span>
    </div>
  );
}

export default function Loader() {
  return (
    <div className="flex items-center justify-center">
      <div className="relative w-12 h-12">
        <div className="absolute top-0 left-0 w-full h-full border-4 border-zinc-200 dark:border-zinc-800 rounded-full"></div>
        <div className="absolute top-0 left-0 w-full h-full border-4 border-transparent border-t-zinc-600 dark:border-t-zinc-400 rounded-full animate-spin"></div>
      </div>
    </div>
  );
}

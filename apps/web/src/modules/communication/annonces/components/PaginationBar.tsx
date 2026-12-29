interface Props {
  page: number;
  totalPages: number;
  loading?: boolean;
  onChange: (page: number) => void;
}

export default function PaginationBar({
  page,
  totalPages,
  loading = false,
  onChange,
}: Props) {
  if (totalPages <= 1) return null;

  return (
    <div className="flex justify-center items-center gap-2 pt-4">
      <button
        type="button"
        className="btn btn-sm"
        disabled={loading || page <= 1}
        onClick={() => onChange(page - 1)}
      >
        Précédent
      </button>
      <span className="btn btn-sm btn-ghost no-animation">
        Page {page} / {totalPages}
      </span>
      <button
        type="button"
        className="btn btn-sm"
        disabled={loading || page >= totalPages}
        onClick={() => onChange(page + 1)}
      >
        Suivant
      </button>
    </div>
  );
}

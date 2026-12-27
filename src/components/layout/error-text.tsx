export function ErrorText({ error }: { error?: { message: string } | string }) {
  if (!error) return null;
  return (
    <p role="alert" className="text-sm text-destructive">
      {typeof error === "string" ? error : error.message}
    </p>
  );
}

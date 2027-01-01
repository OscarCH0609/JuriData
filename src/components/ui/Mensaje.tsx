/** Mensaje de estado tras una acción (guardado, error). */
export function Mensaje({ tipo, texto }: { tipo: "exito" | "error"; texto: string }) {
  return (
    <p
      role={tipo === "error" ? "alert" : "status"}
      className={tipo === "error" ? "text-peligro text-sm" : "text-exito text-sm"}
    >
      {texto}
    </p>
  );
}

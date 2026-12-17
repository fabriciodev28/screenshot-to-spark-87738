import { filamentColor } from '@/lib/manager/colors';

/**
 * Amostra circular da cor do filamento. O nome da cor continua escrito no card, então a amostra é decorativa
 * (aria-hidden); o `title` mostra o nome ao passar o mouse. Cores não reconhecidas ficam como um círculo vazio tracejado.
 */
export function ColorSwatch({ color }: { color: string }) {
  const { css, known } = filamentColor(color);
  return (
    <span
      aria-hidden="true"
      data-known={known}
      title={known ? `Cor: ${color}` : `Cor: ${color} (sem amostra)`}
      className={`inline-block size-5 shrink-0 rounded-full shadow-[inset_0_0_0_1px_rgba(128,128,128,0.55)] ${known ? '' : 'border border-dashed border-muted-foreground'}`}
      {...(known ? { style: { background: css } } : {})}
    />
  );
}

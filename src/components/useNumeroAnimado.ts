import { useEffect, useRef, useState } from "react";

const DURACAO = 500;

/** Faz o número "correr" do valor antigo até o novo. */
export function useNumeroAnimado(alvo: number): number {
  const [mostrado, setMostrado] = useState(alvo);
  const atual = useRef(alvo);

  useEffect(() => {
    const de = atual.current;
    if (de === alvo) return;
    const semMovimento = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const inicio = performance.now();
    let quadro = requestAnimationFrame(function passo(agora) {
      const t = semMovimento ? 1 : Math.min(Math.max((agora - inicio) / DURACAO, 0), 1);
      atual.current = Math.round(de + (alvo - de) * (1 - (1 - t) ** 3));
      setMostrado(atual.current);
      if (t < 1) quadro = requestAnimationFrame(passo);
    });
    return () => cancelAnimationFrame(quadro);
  }, [alvo]);

  return mostrado;
}

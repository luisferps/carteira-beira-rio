import { passoVirada, carregaIndices } from './api.mjs';

/* virada do ano: a cada 15 minutos refaz os boletos em aberto de parcelas atrasadas do ano anterior com a correção de janeiro.
   Sem correção aplicada ou sem boleto pendente, só consulta e sai. */
export default async () => {
  try { await carregaIndices(true); console.log('virada', JSON.stringify(await passoVirada(20000))); }
  catch (e) { console.error('virada', e.message); }
};

export const config = { schedule: '*/15 * * * *' };

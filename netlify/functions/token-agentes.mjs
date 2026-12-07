import { entregaTokenAgentes } from './api.mjs';

export default async () => {
  try { console.log('token_agentes', JSON.stringify(await entregaTokenAgentes())); }
  catch (e) { console.error('token_agentes', e.message); }
};

export const config = { schedule: '*/10 * * * *' };

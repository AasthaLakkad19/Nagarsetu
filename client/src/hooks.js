import { useCallback, useEffect, useState } from 'react';
import api, { errMsg } from './api.js';
export function useLoad(url, params) {
  const [body, setBody] = useState(null), [err, setErr] = useState('');
  const key = JSON.stringify(params || {});
  const reload = useCallback(() => { api.get(url, { params: JSON.parse(key) }).then(r => { setBody(r.data); setErr(''); }).catch(e => setErr(errMsg(e))); }, [url, key]);
  useEffect(() => { setBody(null); reload(); }, [reload]);
  return { body, data: body?.data, pagination: body?.pagination, err, reload };
}

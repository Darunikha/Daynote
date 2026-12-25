import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';

// Kept between visits so a panel opens with its contents already there. Tied to
// the account, so signing in as someone else starts empty.
const remembered = {};

/**
 * Something the signed-in person has collected (stickers, layouts). `list` is
 * null until it has loaded once; it is refreshed every time it is shown.
 */
export default function useMine(kind, fetchList) {
  const userId = useAuth().user?._id;
  const known = () => (remembered[kind]?.userId === userId ? remembered[kind].list : null);
  const [list, setList] = useState(known);
  const [failed, setFailed] = useState(false);

  const update = useCallback(
    (change) => {
      const before = remembered[kind]?.userId === userId ? remembered[kind].list : [];
      remembered[kind] = { userId, list: change(before) };
      setList(remembered[kind].list);
    },
    [kind, userId]
  );

  const reload = useCallback(() => {
    setFailed(false);
    return fetchList()
      .then((items) => update(() => items))
      .catch(() => setFailed(true));
  }, [fetchList, update]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { list, update, failed, reload };
}

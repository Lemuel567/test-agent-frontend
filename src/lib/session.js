// Who is signed in, and what this server allows. App fills this in.
import { createContext, useContext } from 'react';

export const SessionContext = createContext(null);
export const useSession = () => useContext(SessionContext);

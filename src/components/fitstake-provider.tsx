import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import {
  useQuery,
  useSuspenseQuery,
  useMutation,
  useQueryClient,
  queryOptions,
} from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import type { User } from "@supabase/supabase-js";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import {
  getPublicWorkspace,
  getWorkspace,
  mutateWorkspace,
  type FitMutation,
} from "@/lib/fitstake.functions";
export const publicOptions = queryOptions({
  queryKey: ["public-workspace"],
  queryFn: () => getPublicWorkspace(),
  staleTime: 60000,
});
type Workspace = Awaited<ReturnType<typeof getWorkspace>>;
type Context = {
  user: User | null;
  ready: boolean;
  data: Workspace | null;
  publicData: Awaited<ReturnType<typeof getPublicWorkspace>>;
  pending: boolean;
  loadFailed: boolean;
  run: (d: FitMutation) => Promise<unknown>;
  authOpen: boolean;
  setAuthOpen: (v: boolean) => void;
  requireAccount: () => boolean;
  refresh: () => Promise<void>;
  sarvamConsent: boolean;
  setSarvamConsent: (value: boolean) => void;
};
const WorkspaceContext = createContext<Context | null>(null);
export function FitStakeProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [sarvamPermission, setSarvamPermission] = useState<{
    owner: string;
    allowed: boolean;
  } | null>(null);
  const { data: publicData } = useSuspenseQuery(publicOptions);
  const client = useQueryClient();
  const get = useServerFn(getWorkspace);
  const mutate = useServerFn(mutateWorkspace);
  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (["INITIAL_SESSION", "SIGNED_IN", "SIGNED_OUT", "USER_UPDATED"].includes(event)) {
        setUser(session?.user ?? null);
        setReady(true);
        if (event === "SIGNED_OUT") client.removeQueries({ queryKey: ["workspace"] });
      }
    });
    void supabase.auth.getUser().then(({ data }) => {
      setUser(data.user);
      setReady(true);
    });
    return () => subscription.unsubscribe();
  }, []);
  const workspace = useQuery({
    queryKey: ["workspace", user?.id],
    queryFn: () => get(),
    enabled: !!user,
    retry: 1,
  });
  useEffect(() => {
    if (workspace.error) toast.error(workspace.error.message);
  }, [workspace.error]);
  const refresh = async () => {
    await Promise.all([
      client.invalidateQueries({ queryKey: ["workspace"] }),
      client.invalidateQueries({ queryKey: ["public-workspace"] }),
      client.invalidateQueries({ queryKey: ["scores"] }),
    ]);
  };
  const mutation = useMutation({
    mutationFn: (d: FitMutation) => mutate({ data: d }),
    onSuccess: refresh,
    onError: (error) => toast.error(error.message),
  });
  return (
    <WorkspaceContext.Provider
      value={{
        user,
        ready,
        data: workspace.data ?? null,
        publicData,
        pending: mutation.isPending,
        loadFailed: !!user && workspace.isError && !workspace.data,
        run: (d) => mutation.mutateAsync(d),
        authOpen,
        setAuthOpen,
        sarvamConsent:
          sarvamPermission?.owner === (user?.id ?? "guest") && sarvamPermission.allowed,
        setSarvamConsent: (allowed) => setSarvamPermission({ owner: user?.id ?? "guest", allowed }),
        requireAccount: () => {
          if (!user) {
            setAuthOpen(true);
            return false;
          }
          return true;
        },
        refresh,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}
export function useFitStake() {
  const context = useContext(WorkspaceContext);
  if (!context) throw new Error("FitStake provider missing");
  return context;
}

import { afterEach, expect, it, vi } from "vitest";
import { authenticate, signOut } from "../src/app/(public)/acceso/actions";

const auth = vi.hoisted(() => ({
  resend: vi.fn(),
  signInWithOtp: vi.fn(),
  signInWithPassword: vi.fn(),
  signOut:vi.fn(),
}));
const erase=vi.hoisted(()=>vi.fn());
vi.mock("next/headers",()=>({cookies:async()=>({
  getAll:()=>[{name:"sb-proyecto-auth-token.0"},{name:"sb-proyecto-auth-token.1"},{name:"preferencias"}],
  delete:erase,
})}));
const { unavailable } = vi.hoisted(() => ({ unavailable: vi.fn() }));
vi.mock("@/lib/connection", async () => ({
  ...await import("../src/lib/connection"),
  localAuthUnavailable: unavailable,
}));
vi.mock("@/lib/supabase", () => ({
  configured: true,
  database: async () => ({ auth }),
}));

afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllEnvs();
});

function resend() {
  const form = new FormData();
  form.set("mode", "resend");
  form.set("email", "prueba@example.test");
  return form;
}
it("el acceso por código responde igual para una cuenta conocida y desconocida",async()=>{
  auth.signInWithOtp.mockResolvedValueOnce({error:null}).mockResolvedValueOnce({error:{status:422}});
  const prev={message:"",loginCode:true};
  expect(await authenticate(prev,resend())).toEqual(await authenticate(prev,resend()));
});
it("elimina los fragmentos de sesión aunque Auth esté caído",async()=>{
  unavailable.mockResolvedValue(true);
  await expect(signOut()).rejects.toThrow(/NEXT_REDIRECT/);
  expect(erase.mock.calls).toEqual([["sb-proyecto-auth-token.0"],["sb-proyecto-auth-token.1"]]);
});

it("informa del bloqueo del servicio local antes de intentar validar una contraseña", async () => {
  unavailable.mockResolvedValue(true);
  const form = resend();
  form.set("mode", "password");
  const result = await authenticate({ message: "" }, form);
  expect(result.message).toContain("El servicio de acceso del almacén está detenido");
  expect(auth.signInWithPassword).not.toHaveBeenCalled();
});

it("indica la bandeja local para el registro y avisa si el reenvío está limitado", async () => {
  vi.stubEnv("AP_LOCAL_INBOX", "http://127.0.0.1:55585");
  auth.resend.mockResolvedValueOnce({ error: null }).mockResolvedValueOnce({ error: { status: 429 } });
  const state = await authenticate({ message: "" }, resend());
  expect(state.message).toContain("bandeja de pruebas");
  expect((await authenticate(state, resend())).message).toContain("Espera un minuto");
});

it("reenvía el código de acceso de una cuenta existente al correo configurado", async () => {
  vi.stubEnv("AP_LOCAL_INBOX", "");
  auth.signInWithOtp.mockResolvedValue({ error: null });
  const state = await authenticate({ message: "", loginCode: true }, resend());
  expect(state.message).toContain("Consulta tu correo");
  expect(auth.signInWithOtp).toHaveBeenCalledWith({ email: "prueba@example.test", options: { shouldCreateUser: false } });
  expect(auth.resend).not.toHaveBeenCalled();
});

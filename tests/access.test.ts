import { afterEach, expect, it, vi } from "vitest";
import { authenticate } from "../src/app/(public)/acceso/actions";

const auth = vi.hoisted(() => ({
  resend: vi.fn(),
  signInWithOtp: vi.fn(),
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

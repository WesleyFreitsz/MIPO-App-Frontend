import React from "react";
import * as MipoAlert from "../../components/ui/MipoAlert";
import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import LoginScreen from "../LoginScreen";
import { AxiosError, AxiosHeaders } from "axios";
import { renderWithProviders } from "../../test-utils/renderWithProviders";
import { api } from "../../services/api";

const mockSignIn = jest.fn();
const mockSignUp = jest.fn();

jest.mock("../../context/AuthContext", () => ({
  useAuth: () => ({ signIn: mockSignIn, signUp: mockSignUp }),
}));
jest.mock("../../services/api", () => ({ api: { get: jest.fn(async () => ({ data: { version: "2", minAge: 18 } })), post: jest.fn() } }));
jest.mock("../../components/BirthDateField", () => {
  const { TextInput } = jest.requireActual<typeof import("react-native")>("react-native");
  return {
    BirthDateField: ({ onChange }: { onChange: (date: Date) => void }) => <TextInput placeholder="Nascimento" onChangeText={(text: string) => onChange(new Date(`${text}T12:00:00`))} />,
  };
});

const mockedPost = api.post as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(MipoAlert, "showAlert").mockImplementation(() => undefined);
});

async function type(placeholder: string, value: string) {
  await fireEvent.changeText(screen.getByPlaceholderText(placeholder), value);
}

test("login mostra a marca e entra com e-mail e senha", async () => {
  await renderWithProviders(<LoginScreen />);
  expect(screen.getByText("mipo")).toBeTruthy();
  expect(screen.getByText("a sua mesa tá te esperando")).toBeTruthy();
  await type("seu@email.com", "ana@exemplo.com");
  await type("Senha", "segredo");
  await fireEvent.press(screen.getByRole("button", { name: "Entrar" }));
  expect(mockSignIn).toHaveBeenCalledWith({ login: "ana@exemplo.com", password: "segredo" });
});

test("cadastro pede nome, nascimento, e-mail repetido e aceite dos termos", async () => {
  await renderWithProviders(<LoginScreen />);
  await fireEvent.press(screen.getByRole("button", { name: "Criar conta" }));
  await type("Seu nome", "Ana Souza");
  await type("Nascimento", "1998-05-20");
  await type("seu@email.com", "ana@exemplo.com");
  await type("Repita seu e-mail", "ana@exemplo.com");
  await type("Senha", "segredo");
  await fireEvent.press(screen.getByRole("checkbox"));
  await fireEvent.press(screen.getByRole("button", { name: "Criar conta" }));
  expect(mockSignUp).toHaveBeenCalledWith({
    name: "Ana Souza",
    login: "ana@exemplo.com",
    password: "segredo",
    birthDate: "1998-05-20",
    termsVersion: "2",
  });
});

test("cadastro com e-mails diferentes avisa e não cria conta", async () => {
  await renderWithProviders(<LoginScreen />);
  await fireEvent.press(screen.getByRole("button", { name: "Criar conta" }));
  await type("seu@email.com", "ana@exemplo.com");
  await type("Repita seu e-mail", "outra@exemplo.com");
  await fireEvent.press(screen.getByRole("button", { name: "Criar conta" }));
  expect(MipoAlert.showAlert).toHaveBeenCalledWith("Confira o e-mail", "Os dois e-mails digitados não são iguais.");
  expect(mockSignUp).not.toHaveBeenCalled();
});

test("esqueci a senha envia o código e abre a tela de código", async () => {
  mockedPost.mockResolvedValueOnce({ data: {} });
  await renderWithProviders(<LoginScreen />);
  await fireEvent.press(screen.getByRole("button", { name: "Esqueci a senha" }));
  expect(screen.queryByPlaceholderText("Senha")).toBeNull();
  await type("seu@email.com", "ana@exemplo.com");
  await fireEvent.press(screen.getByRole("button", { name: "Enviar código" }));
  expect(mockedPost).toHaveBeenCalledWith("/auth/forgot-password", { email: "ana@exemplo.com" });
  await waitFor(() => expect(screen.getByText("Confere seu e-mail!")).toBeTruthy());
  expect(screen.getByText("Mandamos um código de 6 dígitos pra ana@exemplo.com")).toBeTruthy();
});

test("redefinição usa as caixas de código e a nova senha", async () => {
  mockedPost.mockResolvedValue({ data: {} });
  await renderWithProviders(<LoginScreen />);
  await fireEvent.press(screen.getByRole("button", { name: "Esqueci a senha" }));
  await type("seu@email.com", "ana@exemplo.com");
  await fireEvent.press(screen.getByRole("button", { name: "Enviar código" }));
  await waitFor(() => screen.getByLabelText("Código de 6 dígitos"));
  await fireEvent.changeText(screen.getByLabelText("Código de 6 dígitos"), "123456");
  await type("Nova senha", "novaSenha");
  await fireEvent.press(screen.getByRole("button", { name: "Alterar senha" }));
  expect(mockedPost).toHaveBeenLastCalledWith("/auth/reset-password", {
    email: "ana@exemplo.com",
    code: "123456",
    newPassword: "novaSenha",
  });
  await waitFor(() => expect(screen.getByRole("button", { name: "Entrar" })).toBeTruthy());
});

test("erro da API aparece para a pessoa", async () => {
  const config = { headers: new AxiosHeaders() };
  const response = { status: 401, statusText: "", headers: {}, config, data: { message: "Senha incorreta" } };
  mockSignIn.mockRejectedValueOnce(new AxiosError("401", undefined, config, undefined, response));
  await renderWithProviders(<LoginScreen />);
  await fireEvent.press(screen.getByRole("button", { name: "Entrar" }));
  await waitFor(() => expect(MipoAlert.showAlert).toHaveBeenCalledWith("Não deu para continuar", "Senha incorreta", undefined, "error"));
});

test("dá para mostrar e esconder a senha", async () => {
  await renderWithProviders(<LoginScreen />);
  expect(screen.getByPlaceholderText("Senha").props.secureTextEntry).toBe(true);
  await fireEvent.press(screen.getByRole("button", { name: "Mostrar senha" }));
  expect(screen.getByPlaceholderText("Senha").props.secureTextEntry).toBe(false);
});

test("voltar da recuperação leva ao login", async () => {
  await renderWithProviders(<LoginScreen />);
  await fireEvent.press(screen.getByRole("button", { name: "Esqueci a senha" }));
  await fireEvent.press(screen.getByRole("button", { name: "Voltar" }));
  expect(screen.getByRole("button", { name: "Entrar" })).toBeTruthy();
});

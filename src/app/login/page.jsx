import AuthForm from "@/components/AuthForm";
export default async function Login({ searchParams }) {
  const { next } = await searchParams;
  return <AuthForm next={next === "/cart" ? "/cart" : "/account"} />;
}

import AuthForm from "@/components/AuthForm";
export default async function Register({ searchParams }) {
  const { next } = await searchParams;
  return <AuthForm register next={next === "/cart" ? "/cart" : "/account"} />;
}

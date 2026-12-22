import { redirect } from "next/navigation";

export default async function Home({ searchParams }: { searchParams: Promise<{ request?: string }> }) {
  const params = await searchParams;
  redirect(params.request === "1" ? "/george-seamless.html?request=1" : "/george-seamless.html");
}

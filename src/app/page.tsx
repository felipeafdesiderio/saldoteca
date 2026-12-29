import { connection } from "next/server";
import { Suspense } from "react";
import { Loading } from "@/components/Loading";
import { SignIn } from "@/components/SignIn";
import { Saldoteca } from "@/components/Saldoteca";
import { getAccess } from "@/server/access";
import { loadUserData } from "@/server/user-data";

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <Suspense fallback={<Loading />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  // Everything below depends on who is visiting, so nothing is prerendered.
  await connection();
  const access = await getAccess();
  if (access.status === "denied") return <SignIn deniedEmail={access.email} />;
  if (access.status === "signedOut") {
    return <SignIn hasError={(await searchParams).error !== undefined} />;
  }
  const data = await loadUserData(access.userId);
  return <Saldoteca initial={data} email={access.email} />;
}

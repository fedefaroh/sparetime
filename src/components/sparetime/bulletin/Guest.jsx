import { Link } from "@tanstack/react-router";
import Masthead from "@/components/sparetime/bulletin/Masthead";
import { BULLETIN_PLACE } from "@/lib/bulletin";

/** Signed out: what Bulletin is, and the two ways in. */
export default function Guest() {
  const back = { returnTo: BULLETIN_PLACE };
  return (
    <div className="mx-auto max-w-[24rem] space-y-5">
      <Masthead>A place to leave a note.</Masthead>
      <p className="text-[15px] leading-relaxed">Write something short, or share what you found in Sparetime. Newest first, and it ends. You log on with your Sparetime account.</p>
      <div className="grid gap-2">
        <Link to="/login" search={back} className="st-hand st-button st-button-primary w-full">Sign in to log on</Link>
        <Link to="/register" search={back} className="st-hand st-button w-full">Create an account</Link>
      </div>
    </div>
  );
}

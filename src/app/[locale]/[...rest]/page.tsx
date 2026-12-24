import { notFound } from "next/navigation";

/** Sends any unknown address to the not found page of its language. */
export default function CatchAll() {
  notFound();
}

"use client";

import { useOrigins } from "../places/store";
import { Cards, type CardsProps } from "./cards";
import { originsOf } from "./origins";

export function NearCards(props: Omit<CardsProps, "origins">) {
  return <Cards {...props} origins={originsOf(props.address.near, useOrigins(), props.lang)} />;
}

import { queryOptions } from "@tanstack/react-query";
import { getClients } from "./public-dashboard";
import { getExampleWithdrawals } from "./withdrawals.functions";

export const withdrawalOptions = () => queryOptions({
  queryKey: ["withdrawals", "public-example"],
  queryFn: async () => ({ clients: await getClients(), records: await getExampleWithdrawals() }),
});

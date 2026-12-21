import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import Billing, {
  action as billingAction,
  loader as billingLoader,
} from "./app.billing";

export const loader = (args: LoaderFunctionArgs) => billingLoader(args);
export const action = (args: ActionFunctionArgs) => billingAction(args);
export default Billing;

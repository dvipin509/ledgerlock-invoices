import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import Settings, {
  action as settingsAction,
  loader as settingsLoader,
} from "./app.settings";

export const loader = (args: LoaderFunctionArgs) => settingsLoader(args);
export const action = (args: ActionFunctionArgs) => settingsAction(args);
export default Settings;

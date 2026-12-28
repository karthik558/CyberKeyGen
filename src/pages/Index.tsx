import { ThemeProvider } from "@/components/ThemeProvider";
import PasswordGenerator from "@/components/PasswordGenerator";

export default function Index() {
  return (
    <ThemeProvider defaultTheme="light">
      <PasswordGenerator />
    </ThemeProvider>
  );
}

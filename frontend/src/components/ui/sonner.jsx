import { Toaster as Sonner } from "sonner";
import { useTheme } from "@/context/ThemeContext";

function Toaster(props) {
  const { theme } = useTheme();
  return (
    <Sonner
      theme={theme}
      position="top-right"
      toastOptions={{
        classNames: {
          toast: "!glass-strong !rounded-xl !text-foreground !border-border",
          description: "!text-muted-foreground",
        },
      }}
      {...props}
    />
  );
}

export { Toaster };

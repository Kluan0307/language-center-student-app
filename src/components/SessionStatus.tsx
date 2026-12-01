import {ConnectionCheck} from './ConnectionCheck';
import { useState,useEffect } from "react";
import { Text } from "react-native";
import { useSession } from "../providers/SessionProvider";
import { Button, Screen, StateView } from "./ui";
import { theme } from "../theme/tokens";
export function SessionStatus() {
  const session = useSession();
  const [error, setError] = useState<string>();
  const [slow,setSlow]=useState(false);useEffect(()=>{setSlow(false);if(session.status!=='loading')return;const timer=setTimeout(()=>setSlow(true),10000);return()=>clearTimeout(timer);},[session.status]);
  return (
    <Screen>
      <StateView
        title={
          session.status === "loading"
            ? "Đang mở ứng dụng"
            : "Chưa thể mở phiên"
        }
        description={session.message ?? "Vui lòng chờ trong giây lát."}
        loading={session.status === "loading"}
        action={
          session.status === "error"
            ? { title: "Thử lại", onPress: session.retry }
            : undefined
        }
      />
      {(session.status === "error"||slow) && (
        <Button
          title="Thoát phiên trên thiết bị này"
          secondary
          onPress={() => {
            void session
              .clearLocalSession()
              .catch(() => setError("Chưa xóa được phiên. Vui lòng thử lại."));
          }}
        />
      )}
      {session.status === "error"&&<ConnectionCheck/>}
      {slow&&<Text style={{color:theme.colors.text}}>Việc mở phiên đang lâu hơn bình thường. Bạn có thể quay lại đăng nhập và thử lại.</Text>}
      {error && (
        <Text accessibilityRole="alert" style={{ color: theme.colors.danger }}>
          {error}
        </Text>
      )}
    </Screen>
  );
}

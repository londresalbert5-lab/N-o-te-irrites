package ao.naoteirrites.app;

import android.os.Bundle;
import android.view.View;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

/** Ecrã imersivo: as barras do Android ficam escondidas e aparecem ao deslizar. */
public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(RedePlugin.class);
        super.onCreate(savedInstanceState);
        // A voz dos outros toca sem precisar de um toque no ecrã.
        getBridge().getWebView().getSettings().setMediaPlaybackRequiresUserGesture(false);
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        // Só o teclado encolhe a página, para não tapar a caixa de mensagem.
        View conteudo = findViewById(android.R.id.content);
        ViewCompat.setOnApplyWindowInsetsListener(conteudo, (view, insets) -> {
            Insets teclado = insets.getInsets(WindowInsetsCompat.Type.ime());
            view.setPadding(0, 0, 0, teclado.bottom);
            return WindowInsetsCompat.CONSUMED;
        });
        esconderBarras();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) esconderBarras();
    }

    private void esconderBarras() {
        WindowInsetsControllerCompat controlo =
            WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        controlo.setSystemBarsBehavior(
            WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        controlo.hide(WindowInsetsCompat.Type.systemBars());
    }
}

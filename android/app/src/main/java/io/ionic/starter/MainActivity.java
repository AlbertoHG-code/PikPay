package io.ionic.starter;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;
import io.ionic.starter.nfc.NfcPlugin;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(NfcPlugin.class);

        super.onCreate(savedInstanceState);

        EdgeToEdge.enable(this);
    }
}
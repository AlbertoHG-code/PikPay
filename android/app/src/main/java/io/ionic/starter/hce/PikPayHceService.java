package io.ionic.starter.hce;

import android.nfc.cardemulation.HostApduService;
import android.os.Bundle;
import android.util.Log;
import android.content.SharedPreferences;

public class PikPayHceService extends HostApduService {

    private static final String TAG = "PikPayHCE";

    // Identificador de aplicación NFC de PikPaY
    private static final String SELECT_APDU =
        "00A4040007F04B5059413031";

    private byte[] obtenerReferencia() {

    SharedPreferences preferences =
        getSharedPreferences(
            "PikPayNFC",
            MODE_PRIVATE
        );

    String reference = preferences.getString(
        "hce_reference",
        "SIN_REFERENCIA"
    );

    return reference.getBytes(
        java.nio.charset.StandardCharsets.UTF_8
    );
}

    @Override
    public byte[] processCommandApdu(
        byte[] commandApdu,
        Bundle extras
    ) {

        if (commandApdu == null) {
            Log.e(TAG, "Se recibió un comando APDU nulo");

            return new byte[] {
                (byte) 0x6F, (byte) 0x00
            };
        }

        String command = bytesToHex(commandApdu);

        Log.i(TAG, "Comando recibido: " + command);

        if (command.equalsIgnoreCase(SELECT_APDU)) {

            Log.i(TAG, "Aplicación PikPaY seleccionada");

            byte[] referencia = obtenerReferencia();

            byte[] response = new byte[referencia.length + 2];

            System.arraycopy(
                referencia, 0,
                response, 0,
                referencia.length
            );

            response[response.length - 2] = (byte) 0x90;
            response[response.length - 1] = (byte) 0x00;

            Log.i(TAG, "Enviando referencia NFC: " +
                new String(referencia,
                     java.nio.charset.StandardCharsets.UTF_8));

            return response;
        }

        Log.w(TAG, "Comando APDU no reconocido");

        return new byte[] {
            (byte) 0x6D, (byte) 0x00
        };
    }

    @Override
    public void onDeactivated(int reason) {
        Log.i(TAG, "Comunicación NFC finalizada. Motivo: " + reason);
    }

    private String bytesToHex(byte[] data) {
        StringBuilder result = new StringBuilder();

        for (byte b : data) {
            result.append(
                String.format("%02X", b & 0xFF)
            );
        }

        return result.toString();
    }
}

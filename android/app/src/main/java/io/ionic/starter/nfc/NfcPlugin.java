
package io.ionic.starter.nfc;

import android.nfc.NfcAdapter;
import android.nfc.Tag;
import android.nfc.tech.IsoDep;
import android.content.pm.PackageManager;
import android.os.Bundle;
import android.util.Log;
import android.content.SharedPreferences;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.IOException;
import java.nio.charset.StandardCharsets;

@CapacitorPlugin(name = "Nfc")
public class NfcPlugin extends Plugin {

    private static final String TAG = "PikPayReader";

    private static final byte[] SELECT_APDU = {
        (byte) 0x00, (byte) 0xA4, (byte) 0x04,
        (byte) 0x00, (byte) 0x07, (byte) 0xF0,
        (byte) 0x4B, (byte) 0x50, (byte) 0x59,
        (byte) 0x41, (byte) 0x30, (byte) 0x31
    };

    private NfcAdapter nfcAdapter;
    private volatile PluginCall readerCall;
    private volatile int readerSessionId = 0;

    @PluginMethod
    public void checkAvailability(PluginCall call) {

        NfcAdapter adapter =
            NfcAdapter.getDefaultAdapter(getContext());

        JSObject result = new JSObject();

        result.put("available", adapter != null);
        result.put("enabled",
            adapter != null && adapter.isEnabled());

        call.resolve(result);
    }

    @PluginMethod
    public void checkHceSupport(PluginCall call) {

        boolean supported = getContext()
            .getPackageManager()
            .hasSystemFeature(
                PackageManager.FEATURE_NFC_HOST_CARD_EMULATION
            );

        JSObject result = new JSObject();
        result.put("supported", supported);

        call.resolve(result);
    }

    @PluginMethod
    public void startReader(PluginCall call) {

        nfcAdapter =
            NfcAdapter.getDefaultAdapter(getContext());

        if (nfcAdapter == null) {
            call.reject("Este dispositivo no tiene NFC.");
            return;
        }

        if (!nfcAdapter.isEnabled()) {
            call.reject("Activa el NFC del dispositivo.");
            return;
        }

        int sessionId = ++readerSessionId;

        PluginCall previousCall = readerCall;

        readerCall = call;
        call.setKeepAlive(true);

        // Cancelar cualquier lectura anterior pendiente.
        if (previousCall != null) {
            previousCall.setKeepAlive(false);
            previousCall.reject(
                "La lectura NFC anterior fue reemplazada."
            );
        }

        int flags =
            NfcAdapter.FLAG_READER_NFC_A |
            NfcAdapter.FLAG_READER_NFC_B |
            NfcAdapter.FLAG_READER_SKIP_NDEF_CHECK;

        Bundle options = new Bundle();

        options.putInt(
            NfcAdapter.EXTRA_READER_PRESENCE_CHECK_DELAY,
            250
        );

        getActivity().runOnUiThread(() -> {

            if (sessionId != readerSessionId) {
                return;
            }

            // Reiniciar el lector antes de activarlo.
            nfcAdapter.disableReaderMode(getActivity());

            nfcAdapter.enableReaderMode(
                getActivity(),
                tag -> procesarEtiqueta(tag, sessionId),
                flags,
                options
            );

            Log.i(TAG,
                "Lector NFC activado. Acerca el dispositivo a otro teléfono.");
        });
    }

    private void procesarEtiqueta(Tag tag, int sessionId) {

        if (sessionId != readerSessionId) {
            return;
        }

        Log.i(TAG, "Dispositivo NFC detectado.");

        IsoDep isoDep = IsoDep.get(tag);

        if (isoDep == null) {
            finalizarConError(
                "El dispositivo detectado no es compatible con ISO-DEP.",
                sessionId
            );
            return;
        }

        try {

            isoDep.connect();
            isoDep.setTimeout(5000);

            Log.i(TAG, "Enviando comando SELECT APDU.");

            byte[] response =
                isoDep.transceive(SELECT_APDU);

            if (response == null || response.length < 2) {
                finalizarConError(
                    "Respuesta NFC inválida.",
                    sessionId
                );
                return;
            }

            int length = response.length;

            int sw1 = response[length - 2] & 0xFF;
            int sw2 = response[length - 1] & 0xFF;

            boolean success =
                sw1 == 0x90 && sw2 == 0x00;

            String message = new String(
                response,
                0,
                length - 2,
                StandardCharsets.UTF_8
            );

            Log.i(TAG, "Respuesta recibida: " + message);

            Log.i(TAG, String.format(
                "Código de respuesta: %02X%02X",
                sw1, sw2
            ));

            JSObject result = new JSObject();

            result.put("success", success);
            result.put("message", message);
            result.put(
                "statusWord",
                String.format("%02X%02X", sw1, sw2)
            );

            finalizarLectura(result, sessionId);

        } catch (IOException e) {

            Log.e(TAG,
                "Error durante la comunicación NFC.", e);

            finalizarConError(
                "No se pudo completar la comunicación NFC: "
                + e.getMessage(),
                sessionId
            );

        } finally {

            try {
                if (isoDep.isConnected()) {
                    isoDep.close();
                }
            } catch (IOException e) {
                Log.e(TAG,
                    "Error al cerrar la conexión NFC.", e);
            }
        }
    }

    private void finalizarLectura(
        JSObject result,
        int sessionId
    ) {

        if (sessionId != readerSessionId) {
            return;
        }

        PluginCall call = readerCall;
        readerCall = null;

        detenerLectorNativo();

        if (call != null) {
            call.setKeepAlive(false);
            call.resolve(result);
        }
    }

    private void finalizarConError(
        String message,
        int sessionId
    ) {

        if (sessionId != readerSessionId) {
            return;
        }

        PluginCall call = readerCall;
        readerCall = null;

        detenerLectorNativo();

        if (call != null) {
            call.setKeepAlive(false);
            call.reject(message);
        }
    }

    private void detenerLectorNativo() {

        if (nfcAdapter == null || getActivity() == null) {
            return;
        }

        getActivity().runOnUiThread(() -> {
            nfcAdapter.disableReaderMode(getActivity());
            Log.i(TAG, "Lector NFC desactivado.");
        });
    }
    @PluginMethod
public void setHceReference(PluginCall call) {

    String reference = call.getString("reference");

    if (reference == null || reference.trim().isEmpty()) {
        call.reject("La referencia NFC no puede estar vacía.");
        return;
    }

    if (reference.length() > 64) {
        call.reject("La referencia NFC es demasiado larga.");
        return;
    }

    SharedPreferences preferences =
        getContext().getSharedPreferences(
            "PikPayNFC",
            android.content.Context.MODE_PRIVATE
        );

    preferences.edit()
        .putString("hce_reference", reference)
        .apply();

    JSObject result = new JSObject();
    result.put("success", true);

    call.resolve(result);
}

    @PluginMethod
    public void stopReader(PluginCall call) {

        readerSessionId++;

        PluginCall pendingCall = readerCall;
        readerCall = null;

        if (pendingCall != null) {
            pendingCall.setKeepAlive(false);
            pendingCall.reject("Lectura NFC cancelada.");
        }

        detenerLectorNativo();

        Log.i(TAG, "Solicitud de detener lector NFC.");

        call.resolve();
    }
}

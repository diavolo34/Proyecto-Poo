package com.atestackdev.construtrack;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public final class ReceptorArranque extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (context != null && intent != null && Intent.ACTION_BOOT_COMPLETED.equals(intent.getAction())) {
            ServicioAlertasJob.programar(context);
        }
    }
}

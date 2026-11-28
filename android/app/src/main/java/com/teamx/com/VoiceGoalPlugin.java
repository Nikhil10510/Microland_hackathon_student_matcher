package com.teamx.com;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.speech.RecognizerIntent;

import androidx.activity.result.ActivityResult;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.ArrayList;

@CapacitorPlugin(name = "VoiceGoal")
public class VoiceGoalPlugin extends Plugin {

    @PluginMethod
    public void dictate(PluginCall call) {
        Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        intent.putExtra(
            RecognizerIntent.EXTRA_LANGUAGE_MODEL,
            RecognizerIntent.LANGUAGE_MODEL_FREE_FORM
        );
        intent.putExtra(RecognizerIntent.EXTRA_PROMPT, "Describe your team goal");
        intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);

        try {
            startActivityForResult(call, intent, "onDictationResult");
        } catch (ActivityNotFoundException error) {
            call.reject("Speech input is unavailable on this phone. You can type your goal.");
        }
    }

    @ActivityCallback
    private void onDictationResult(PluginCall call, ActivityResult result) {
        if (call == null) return;

        String text = "";
        Intent data = result.getData();

        if (result.getResultCode() == Activity.RESULT_OK && data != null) {
            ArrayList<String> matches =
                data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);

            if (matches != null && !matches.isEmpty() && matches.get(0) != null) {
                text = matches.get(0).trim();
            }
        }

        JSObject response = new JSObject();
        response.put("text", text);
        call.resolve(response);
    }
}
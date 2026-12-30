"use client";

import { Dispatch, SetStateAction, useState } from "react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useParams } from "next/navigation";
import {
  FormProvider,
  SubmitHandler,
  useForm,
  useFormContext,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  createConversationalModel,
  updateConversationalModel,
} from "@/actions";
import { toast } from "sonner";
import { BarLoaderFullScreenWidth } from "../../ui/bar_loader";
import {
  ConversationModelCreateSchema,
  ConversationModelSchema,
} from "typesense/lib/Typesense/ConversationModel";
import {
  LocalConversationModel,
  LocalConversationModelSchema,
} from "@/zod/create_conversation_model";
import LabelledInput from "../add_collection_field/labelled_input";
import { omitUnchangedSecrets } from "@/lib/omit_unchanged_secrets";
import { flattenReactFormErrors } from "@/lib/flatter_react_form_errors";
import { ModelProviderSelection } from "./selections";
import { localToApiConversationModelCreate } from "@/lib/conversational_model_manipulator";
import ConversationProviderFields from "./conversation_providers_input";
import { CircularSpinner } from "@/components/ui/circular_spinner";
import { ServerActionResult } from "@/actions/create_server_action";

const ShowCreateConversationModelDialog = ({
  setShowDialog,
  showDialog,
  conversationModel,
  isDuplicate,
}: {
  showDialog: boolean;
  setShowDialog: Dispatch<SetStateAction<boolean>>;
  conversationModel:
    ConversationModelSchema | LocalConversationModel | undefined;
  /** Start a new model from the values of `conversationModel`. */
  isDuplicate: boolean;
}) => {
  const params = useParams() as { id: string };
  const modelToEdit = isDuplicate ? undefined : conversationModel;
  const isModelEdit = !!modelToEdit;

  const methods = useForm<LocalConversationModel>({
    defaultValues: {
      ...conversationModel,
      // Typesense only returns the key masked, so a copy needs it again.
      ...(isDuplicate && {
        id: `${conversationModel?.id}-copy`,
        api_key: undefined,
      }),
    },
    resolver: zodResolver(LocalConversationModelSchema),
  });
  const {
    setError,
    register,
    formState: { isSubmitting, errors },
  } = methods;

  const generateAPIKey: SubmitHandler<LocalConversationModel> = async (
    formData,
  ) => {
    try {
      let createdModel: ServerActionResult<
        ConversationModelCreateSchema | undefined
      >;
      if (modelToEdit) {
        createdModel = await updateConversationalModel(
          params.id,
          modelToEdit.id,
          omitUnchangedSecrets(
            {
              ...localToApiConversationModelCreate(formData),
              // Leaving it out would keep the old prompt.
              system_prompt: formData.system_prompt ?? "",
            },
            modelToEdit,
          ),
        );
      } else {
        createdModel = await createConversationalModel(
          params.id,
          localToApiConversationModelCreate(formData),
        );
      }
      if (!createdModel.success) {
        setError("root", {
          message: createdModel.error,
        });
        toast.error("Error", {
          description: createdModel.error,
          className: "font-mono",
        });
        return;
      }
      setShowDialog(false);
      toast.success("Success", {
        description: `Conversation model ${isModelEdit ? "edited" : "created"} successfully`,
        className: "font-mono",
      });
    } catch (error) {
      setError("root", {
        message: "Something went wrong",
      });
      toast.error("Error", {
        description: "Uh oh! Something went wrong.",
        className: "font-mono",
      });
    }
  };

  return (
    <Dialog open={showDialog} onOpenChange={(open) => setShowDialog(open)}>
      <DialogContent className="sm:max-w-[425px] overflow-y-auto max-h-[95vh] lg:max-w-2xl">
        {isSubmitting && <BarLoaderFullScreenWidth loading={isSubmitting} />}
        <FormProvider {...methods}>
          <form onSubmit={methods.handleSubmit(generateAPIKey)}>
            <DialogHeader>
              <DialogTitle className="font-mono">
                {isModelEdit ? "Edit" : isDuplicate ? "Duplicate" : "Create"}{" "}
                Conversation Model
              </DialogTitle>
              {isModelEdit && (
                <DialogDescription className="font-mono">
                  Changes apply to everything that uses this model, including
                  your own apps. Duplicate it to experiment safely.
                </DialogDescription>
              )}
              {isDuplicate && (
                <DialogDescription className="font-mono">
                  Enter the API key again if the model needs one. Typesense
                  never returns the full key.
                </DialogDescription>
              )}
            </DialogHeader>
            <ModelProviderSelection />
            <LabelledInput
              id="id"
              placeHolder="Enter Id"
              title="Id"
              disabled={isModelEdit}
              {...register("id")}
            />
            <ConversationProviderFields />
            <div>
              {flattenReactFormErrors(errors).map((error, index) => (
                <p
                  className="text-destructive text-sm font-mono w-full break-all"
                  key={index}
                >
                  {error}
                </p>
              ))}
            </div>
            <DialogFooter>
              {isSubmitting && <CircularSpinner size={20} />}
              <DialogClose asChild>
                <Button variant="outline" className="font-mono">
                  Cancel
                </Button>
              </DialogClose>
              <Button type="submit" className="font-mono">
                {isModelEdit ? "Edit" : "Create"}
              </Button>
            </DialogFooter>
          </form>
        </FormProvider>
      </DialogContent>
    </Dialog>
  );
};

export const useCreateCollectConversationModelFieldForm = () =>
  useFormContext<LocalConversationModel>();

export const useCreateConversationModelDialog = () => {
  const [showDialog, setShowDialog] = useState(false);
  const [conversationModel, setConversationModel] = useState<
    ConversationModelSchema | LocalConversationModel | undefined
  >();

  const [isDuplicate, setIsDuplicate] = useState(false);

  const [openCount, setOpenCount] = useState(0);

  // An element, not a component: a component created here would be a new one on
  // every render, which clears the form whenever the page data is refreshed.
  const createConversationModelDialog = (
    <ShowCreateConversationModelDialog
      key={openCount}
      showDialog={showDialog}
      setShowDialog={setShowDialog}
      conversationModel={conversationModel}
      isDuplicate={isDuplicate}
    />
  );

  const setShowCreateConversationModelDialog = (
    show: boolean,
    conversationModel?: ConversationModelSchema | LocalConversationModel,
    isDuplicate = false,
  ) => {
    setShowDialog(show);
    setConversationModel(conversationModel);
    setIsDuplicate(isDuplicate);
    setOpenCount((count) => count + 1);
  };

  return {
    setShowCreateConversationModelDialog,
    createConversationModelDialog,
  };
};

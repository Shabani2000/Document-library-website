
// DOCUMENT LIBRARY - SUPABASE CONNECTION

const SUPABASE_URL = "https://uabvcawmhswtosrzxexm.supabase.co";

const DOWNLOAD_FUNCTION_URL =
    "https://uabvcawmhswtosrzxexm.supabase.co/functions/v1/super-task";

const SUPABASE_KEY = "sb_publishable_Z1eC78z5UE0yuiqninb9xA_qjDz2vSD";

const MIXX_NUMBER = "0777001176";

const db = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

// Kupata na kuonyesha documents


async function loadDocuments() {

    const adminContainer = document.getElementById("adminDocuments");
    const publicContainer = document.getElementById("documentsList");

    if (!adminContainer && !publicContainer) return;

    if (adminContainer) adminContainer.textContent = "Loading documents...";
    if (publicContainer) publicContainer.textContent = "Loading documents...";

    const { data, error } = await db
        .from("documents")
        .select("id, name, file_path, file_type, price_type, price, category, education_level, class_year, subject, document_type, description")
        .order("created_at", { ascending: false });

    if (error) {
        if (adminContainer) adminContainer.textContent = error.message;
        if (publicContainer) publicContainer.textContent = error.message;
        console.error("Documents error:", error);
        return;
    }

    if (!data || data.length === 0) {
        if (adminContainer) adminContainer.textContent = "Hakuna documents zilizopakiwa.";
        if (publicContainer) publicContainer.textContent = "Hakuna documents zilizopatikana.";
        return;
    }

    // ADMIN DOCUMENTS
    if (adminContainer) {
        adminContainer.innerHTML = "";

        data.forEach(doc => {
            const item = document.createElement("div");

            const heading = document.createElement("h3");
            heading.textContent = doc.name;

            const type = document.createElement("p");
            type.textContent = "Type: " + doc.file_type;

            const price = document.createElement("p");
            price.textContent = doc.price_type === "Free"
                ? "Free"
                : "TSh " + doc.price;

            const edit = document.createElement("button");
            edit.textContent = "EDIT";
            edit.onclick = () => editDocument(doc.id);

            const remove = document.createElement("button");
            remove.textContent = "DELETE";
            remove.onclick = () => deleteDocument(doc.id);

            item.append(heading, type, price, edit, remove);
            adminContainer.appendChild(item);
        });
    }

    // PUBLIC DOCUMENTS
    if (publicContainer) {
        publicContainer.innerHTML = "";

        data.forEach(doc => {
            const item = document.createElement("div");
            item.className = "document-card";
            item.dataset.name = doc.name || "";
item.dataset.level = doc.education_level || "";
item.dataset.class = doc.class_year || "";
item.dataset.subject = doc.subject || "";
item.dataset.type = doc.document_type || "";
item.dataset.description = doc.description || "";

            const heading = document.createElement("h3");
            heading.textContent = doc.name;
           // PDF FIRST-PAGE IMAGE PREVIEW
const preview = document.createElement("div");
preview.className = "document-preview";

if ((doc.file_type || "").toUpperCase() === "PDF") {
    preview.textContent = "Loading preview...";

    db.storage
        .from("documents")
        .createSignedUrl(doc.file_path, 3600)
        .then(async ({ data: fileData, error }) => {
            if (error || !fileData) {
                preview.textContent = "Preview unavailable";
                return;
            }

            try {
                const pdf = await pdfjsLib.getDocument(fileData.signedUrl).promise;
                const page = await pdf.getPage(1);

                const baseViewport = page.getViewport({ scale: 1 });
                const scale = Math.min(
                    240 / baseViewport.width,
                    280 / baseViewport.height
                );

                const viewport = page.getViewport({ scale });

                const canvas = document.createElement("canvas");
                const context = canvas.getContext("2d");

                canvas.width = Math.ceil(viewport.width);
                canvas.height = Math.ceil(viewport.height);
                canvas.style.width = "100%";
                canvas.style.height = "100%";

                preview.innerHTML = "";
                preview.appendChild(canvas);

                await page.render({
                    canvasContext: context,
                    viewport: viewport
                }).promise;

            } catch (e) {
                console.error("PDF preview error:", e);
                preview.textContent = "Preview unavailable";
            }
        });
} else {
    preview.textContent = "Word preview coming soon";
}

            const details = document.createElement("button");
            details.textContent = "VIEW DETAILS";

            details.onclick = () => {
                const oldDetails = item.querySelector(".document-details");

                if (oldDetails) {
                    oldDetails.remove();
                    return;
                }

                const info = document.createElement("div");
                info.className = "document-details";

                const title = document.createElement("h3");
                title.textContent = doc.name;

                const type = document.createElement("p");
                type.textContent = "File Type: " + doc.file_type;

                const price = document.createElement("p");
                price.textContent = doc.price_type === "Free"
                    ? "Price: Free"
                    : "Price: TSh " + doc.price;

            const level = document.createElement("p");
level.textContent = "Education Level: " + (doc.education_level || "Not specified");

const classYear = document.createElement("p");
classYear.textContent = "Class / Form / Year: " + (doc.class_year || "Not specified");

const subject = document.createElement("p");
subject.textContent = "Subject: " + (doc.subject || "Not specified");

const documentType = document.createElement("p");
documentType.textContent = "Document Type: " + (doc.document_type || "Not specified");

const description = document.createElement("p");
description.textContent = "Description: " + (doc.description || "No description");

info.append(title, type, level, classYear, subject, documentType, description, price);

                if (doc.price_type === "Free") {
                    const download = document.createElement("button");
                    download.textContent = "DOWNLOAD";

                    download.onclick = async () => {
                        const { data: fileData, error: fileError } =
                            await db.storage
                                .from("documents")
                                .createSignedUrl(doc.file_path, 60);

                        if (fileError || !fileData) {
                            alert("Imeshindikana kupakua document.");
                            console.error(fileError);
                            return;
                        }

                        window.location.href = fileData.signedUrl;
                    };

                    info.appendChild(download);

                } else {
                    const buy = document.createElement("button");
                    buy.textContent = "REQUEST PAYMENT";

                    buy.onclick = async () => {
                        const confirmed = confirm(
                            "Unaomba malipo ya document: " +
                            doc.name +
                            "\nBei: TSh " + doc.price +
                            "\n\nEndelea?"
                        );

                        if (!confirmed) return;

                        buy.disabled = true;
                        buy.textContent = "SENDING...";

                        try {
                            const { data, error } = await db.functions.invoke(
                                "payment-request",
                                {
                                    body: {
                                        document_id: doc.id
                                    }
                                }
                            );

                            if (error) throw error;
                            if (data?.error) throw new Error(data.error);

                            alert(data.message);

                        } catch (error) {
                            console.error("Payment request error:", error);
                            alert("Imeshindikana kutuma ombi.");
                        } finally {
                            buy.disabled = false;
                            buy.textContent = "REQUEST PAYMENT";
                        }
                    };

                    info.appendChild(buy);
                }

                item.appendChild(info);
            };

item.append(preview, heading, details);
            publicContainer.appendChild(item);
        });
    }
}




// Kutafuta na kuchuja documents

function filterDocuments() {

    const getValue = (id) => {
        return (document.getElementById(id)?.value || "")
            .trim()
            .toLowerCase();
    };

    const search = getValue("searchInput");
    const level = getValue("levelFilter");
    const classYear = getValue("classFilter");
    const subject = getValue("subjectFilter");
    const type = getValue("typeFilter");

    document.querySelectorAll(".document-card").forEach(card => {

        const name = card.dataset.name || "";
        const cardLevel = card.dataset.level || "";
        const cardClass = card.dataset.class || "";
        const cardSubject = card.dataset.subject || "";
        const cardType = card.dataset.type || "";
        const description = card.dataset.description || "";

        const matches =
            (name + " " + description + " " + cardSubject)
                .toLowerCase().includes(search) &&
            cardLevel.toLowerCase().includes(level) &&
            cardClass.toLowerCase().includes(classYear) &&
            cardSubject.toLowerCase().includes(subject) &&
            cardType.toLowerCase().includes(type);

        card.style.display = matches ? "" : "none";
    });
}

function searchDocuments() {
    filterDocuments();
}


// Wageni hawaruhusiwi kupakia documents

function uploadDocument() {
    alert("Upload inaruhusiwa kwa msimamizi pekee.");
}

// Anza kuonyesha documents

document.addEventListener("DOMContentLoaded", loadDocuments);

// ADMIN LOGIN SYSTEM

console.log("LOGIN SCRIPT INAFANYA KAZI");
const loginForm = document.getElementById("loginForm");

if (loginForm) {
    loginForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;
        const message = document.getElementById("message");

        message.textContent = "Ingia inaendelea...";

        const { data, error } = await db.auth.signInWithPassword({
            email: email,
            password: password
        });

        if (error) {
            message.textContent = "Login failed: " + error.message;
            console.error("Login error:", error);
            return;
        }

        message.textContent = "Login successful!";
        window.location.href = "dashboard.html";
    });
}
// ADMIN DASHBOARD SYSTEM

const requestsArea = document.getElementById("requests");

if (requestsArea) {

    async function loadPaymentRequests() {

        requestsArea.textContent = "Checking admin access...";

        const { data: sessionData, error: sessionError } =
            await db.auth.getSession();

        if (sessionError || !sessionData.session) {
            window.location.href = "admin.html";
            return;
        }

        const user = sessionData.session.user;

        const { data: admin, error: adminError } = await db
            .from("admin_users")
            .select("user_id")
            .eq("user_id", user.id)
            .maybeSingle();

        if (adminError) {
            requestsArea.textContent =
                "Admin check error: " + adminError.message;
            return;
        }

        if (!admin) {
            requestsArea.textContent = "Access denied. Admin only.";
            return;
        }

        requestsArea.textContent = "Loading requests...";

        const { data: requests, error } = await db
            .from("payment_requests")
            .select("*")
            .order("created_at", { ascending: false });

        if (error) {
            requestsArea.textContent =
                "Error loading requests: " + error.message;
            return;
        }

        requestsArea.replaceChildren();

        if (!requests || requests.length === 0) {
            requestsArea.textContent = "No payment requests found.";
            return;
        }

        requests.forEach(request => {

            const card = document.createElement("div");

            const details = document.createElement("p");

            details.textContent =
                "Document: " + request.document_name +
                " | Amount: TSh " + request.amount +
                " | Phone: " + request.payer_phone +
                " | Transaction: " + request.transaction_id +
                " | Status: " + request.status;

            card.appendChild(details);

            if (request.status === "Pending") {

                const approve = document.createElement("button");
                approve.textContent = "APPROVE";

                approve.onclick = async function () {

                    const confirmed = confirm(
                        "Je, umethibitisha malipo haya kwenye Mixx by Yas?"
                    );

                    if (!confirmed) return;

                    const { error } = await db
                        .from("payment_requests")
                        .update({ status: "Approved" })
                        .eq("id", request.id);

                    if (error) {
                        alert("Error: " + error.message);
                    } else {
                        alert("Payment request approved.");
                        loadPaymentRequests();
                    }
                };

                card.appendChild(approve);
            }

            requestsArea.appendChild(card);
        });
    }

    loadPaymentRequests();

    const logoutButton =
        document.getElementById("logoutButton");

    if (logoutButton) {
        logoutButton.onclick = async function () {
            await db.auth.signOut();
            window.location.href = "admin.html";
        };
    }
}
// PAID DOCUMENT DOWNLOAD
async function downloadPaidDocument(downloadToken) {
    try {
        const response = await fetch(DOWNLOAD_FUNCTION_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "apikey": SUPABASE_KEY,
                "Authorization": "Bearer " + SUPABASE_KEY
            },
            body: JSON.stringify({
                downloadToken: downloadToken
            })
        });

        const result = await response.json();

        if (!response.ok) {
            alert(result.error || "Imeshindikana kupakua.");
            return;
        }

        window.location.href = result.downloadUrl;

    } catch (error) {
        alert("Tatizo la mtandao. Jaribu tena.");
    }
}

         
   
// CHECK APPROVED PAYMENT AND DOWNLOAD
function downloadApprovedDocument() {
    const token = sessionStorage.getItem("pendingDownloadToken");

    if (!token) {
        alert("Bado hakuna download token. Tuma ombi la malipo kwanza.");
        return;
    }

    downloadPaidDocument(token);
}

// ADMIN DOCUMENT UPLOAD SYSTEM


const adminUploadForm = document.getElementById("adminUploadForm");

if (adminUploadForm) {
    adminUploadForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const name = document.getElementById("adminDocName").value.trim();
        const file = document.getElementById("adminDocFile").files[0];
        const priceType = document.getElementById("adminPriceType").value;
        const price = Number(document.getElementById("adminDocPrice").value);
        const category = document.getElementById("adminDocCategory").value;

        const educationLevel = document.getElementById("adminEducationLevel").value;
        const classYear = document.getElementById("adminClassYear").value.trim();
        const subject = document.getElementById("adminSubject").value.trim();
        const documentType = document.getElementById("adminDocumentType").value;
        const description = document.getElementById("adminDescription").value.trim();

        const message = document.getElementById("uploadMessage");

        if (!name || !file || !category || !educationLevel || !subject || !documentType) {
            message.textContent = "Tafadhali jaza sehemu zote zinazohitajika.";
            return;
        }

        const { data: sessionData } = await db.auth.getSession();

        if (!sessionData.session) {
            message.textContent = "Admin login inahitajika.";
            return;
        }

        if (priceType === "Paid" && (!Number.isFinite(price) || price <= 0)) {
            message.textContent = "Weka bei sahihi.";
            return;
        }

        if (priceType === "Free" && price < 0) {
            message.textContent = "Bei si sahihi.";
            return;
        }

        message.textContent = "Uploading...";

        const filePath = Date.now() + "_" + file.name;

        const { error: uploadError } = await db.storage
            .from("documents")
            .upload(filePath, file);

        if (uploadError) {
            message.textContent = "Upload error: " + uploadError.message;
            return;
        }

        const { error: insertError } = await db
            .from("documents")
            .insert([{
                name: name,
                file_path: filePath,
                file_type: file.name.split(".").pop().toUpperCase(),
                price_type: priceType,
                price: priceType === "Free" ? 0 : price,
                category: category,
                education_level: educationLevel,
                class_year: classYear,
                subject: subject,
                document_type: documentType,
                description: description
            }]);

        if (insertError) {
            await db.storage.from("documents").remove([filePath]);
            message.textContent = "Database error: " + insertError.message;
            return;
        }

        message.textContent = "Document uploaded successfully!";

        adminUploadForm.reset();
        loadDocuments();
    });
}




async function deleteDocument(id) {
    const confirmDelete = confirm("Una uhakika unataka kufuta document hii?");

    if (!confirmDelete) return;

    const { error } = await db
        .from("documents")
        .delete()
        .eq("id", id);

    if (error) {
        alert("Imeshindikana kufuta: " + error.message);
        return;
    }

    alert("Document imefutwa kwenye database.");
    loadDocuments();
}
async function editDocument(id) {
    const { data: doc, error } = await db
        .from("documents")
        .select("*")
        .eq("id", id)
        .single();

    if (error) {
        alert("Imeshindikana kupata document: " + error.message);
        return;
    }

    const newName = prompt("Andika jina jipya:", doc.name);

    if (newName === null || newName.trim() === "") return;

    const newPriceType = prompt(
        "Andika Free au Paid:",
        doc.price_type
    );
    const newCategory = prompt(
    "Andika Category (Education, Business, Research, Employment, Technology):",
    doc.category || "Education"
);

    if (!["Free", "Paid"].includes(newPriceType)) {
        alert("Andika Free au Paid pekee.");
        return;
    }

    let newPrice = 0;

    if (newPriceType === "Paid") {
        newPrice = Number(prompt("Andika bei:", doc.price));

        if (!Number.isFinite(newPrice) || newPrice <= 0) {
            alert("Bei si sahihi.");
            return;
        }
    }

  const { error: updateError } = await db
    .from("documents")
    .update({
        name: newName.trim(),
        price_type: newPriceType,
        price: newPrice,
        category: newCategory
    })
    
        .eq("id", id);

    if (updateError) {
        alert("Imeshindikana kubadilisha: " + updateError.message);
        return;
    }

    alert("Document imebadilishwa vizuri!");
    loadDocuments();
}

